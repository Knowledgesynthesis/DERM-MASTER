import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-bi.md. Rules from copyrighted guidance are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'bi-idsa14', label: 'Stevens DL and others. Practice guidelines for the diagnosis and management of skin and soft tissue infections: 2014 update by IDSA. Clin Infect Dis 2014', year: 2014, url: 'https://academic.oup.com/cid/article/59/2/e10/2895845', note: 'text and tables read in part' },
  { id: 'bi-afpimp26', label: 'Impetigo. Am Fam Physician, February 2026', year: 2026, url: 'https://www.aafp.org/afp/2026/0200/impetigo' },
  { id: 'bi-afpimp14', label: 'Hartman-Adams H and others. Impetigo: diagnosis and treatment. Am Fam Physician 2014', year: 2014, url: 'https://aafp.org/pubs/afp/issues/2014/0815/p229.html' },
  { id: 'bi-afpssti26', label: 'Skin and soft tissue infections. Am Fam Physician, May 2026', year: 2026, url: 'https://aafp.org/afp/2026/0500/skin-soft-tissue-infections', note: 'open preview only' },
  { id: 'bi-vandy26', label: "Monroe Carell Jr. Children's Hospital at Vanderbilt: Skin and soft tissue infection guideline, April 2026", year: 2026, url: 'https://www.vumc.org/childrens-quality-safety/sites/default/files/public_files/SSTI-Peds-CPG_04.2026_FINAL.pdf' },
  { id: 'bi-ssss24', label: 'Staphylococcal scalded skin syndrome: open review, PMC11706759', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11706759' },
  { id: 'bi-ssss21', label: 'Staphylococcal scalded skin syndrome and bullous impetigo. Medicina 2021', year: 2021, url: 'https://www.mdpi.com/1648-9144/57/11/1157' },
  { id: 'bi-ssssabx', label: 'Antibiotic choice and outcome in 828 US children with scalded skin syndrome, PMC7929614', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7929614' },
  { id: 'bi-follic', label: 'MSD Manual Professional: Folliculitis', year: 2025, url: 'https://www.msdmanuals.com/professional/infectious-diseases/bacterial-skin-infections/folliculitis' },
  { id: 'bi-malass', label: 'Malassezia (Pityrosporum) folliculitis. J Clin Aesthet Dermatol 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3970831' },
  { id: 'bi-eosin', label: 'StatPearls: Eosinophilic folliculitis', year: 2024, url: 'https://www.statpearls.com/point-of-care/21873' },
  { id: 'bi-gramneg', label: 'Boni R, Nehrhoff B. Treatment of gram-negative folliculitis in patients with acne. Am J Clin Dermatol 2003', year: 2003, url: 'https://pubmed.ncbi.nlm.nih.gov/12680804/', note: 'abstract' },
  { id: 'bi-pfb', label: 'Ogunbiyi A. Pseudofolliculitis barbae: current treatment options. Clin Cosmet Investig Dermatol 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6585396/' },
  { id: 'bi-erythrasma', label: 'MSD Manual Professional: Erythrasma', year: 2025, url: 'https://www.msdmanuals.com/professional/infectious-diseases/bacterial-skin-infections/erythrasma' },
  { id: 'bi-pitted', label: 'Pitted keratolysis: open review, PMC8581522', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8581522' },
  { id: 'bi-perianal', label: 'Perianal streptococcal dermatitis. Am Fam Physician 2000', year: 2000, url: 'https://www.aafp.org/pubs/afp/issues/2000/0115/p391.html' },
  { id: 'bi-clear19', label: 'Huang SS and others. Decolonization to reduce postdischarge infection risk among MRSA carriers. N Engl J Med 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6475519' },
  { id: 'bi-soc', label: 'Diagnosing skin infections in skin of color. J Clin Aesthet Dermatol', year: 2023, url: 'https://jcadonline.com/diagnosing-skin-infections-in-skin-of-color/' },
  { id: 'bi-erysip', label: 'MSD Manual Professional: Erysipelas', year: 2025, url: 'https://www.msdmanuals.com/professional/infectious-diseases/bacterial-skin-infections/erysipelas' },
  { id: 'bi-weng17', label: 'Weng QY and others. Costs and consequences associated with misdiagnosed lower extremity cellulitis. JAMA Dermatol 2017', year: 2017, url: 'https://doi.org/10.1001/jamadermatol.2016.3816' },
  { id: 'bi-alt70', label: 'Raff AB and others. A predictive model for diagnosis of lower extremity cellulitis (ALT-70). J Am Acad Dermatol 2017', year: 2017, url: 'https://doi.org/10.1016/j.jaad.2016.12.044' },
  { id: 'bi-daum17', label: 'Daum RS and others. A placebo-controlled trial of antibiotics for smaller skin abscesses. N Engl J Med 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6886470' },
  { id: 'bi-talan16', label: 'Talan DA and others. Trimethoprim-sulfamethoxazole versus placebo for uncomplicated skin abscess. N Engl J Med 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4851110' },
  { id: 'bi-moran17', label: 'Moran GJ and others. Cephalexin plus trimethoprim-sulfamethoxazole versus cephalexin alone for uncomplicated cellulitis. JAMA 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5815038' },
  { id: 'bi-patch13', label: 'PATCH I: Penicillin to prevent recurrent leg cellulitis, summary. Am Fam Physician 2013', year: 2013, url: 'https://www.aafp.org/afp/2013/1101/p608a', note: 'summary of the N Engl J Med 2013 trial' },
  { id: 'bi-compress', label: 'Webb E and others. Compression therapy to prevent recurrent cellulitis of the leg. N Engl J Med 2020', year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/32786188/', note: 'abstract' },
  { id: 'bi-response', label: 'Early response in cellulitis: a prospective study of 216 patients', year: 2015, url: 'https://core.ac.uk/download/479086564.pdf' },
  { id: 'bi-cultures', label: 'Gunderson CG, Martinello RA. A systematic review of bacteremias in cellulitis and erysipelas. J Infect 2012', year: 2012, url: 'https://read.qxmd.com/read/22101078/', note: 'abstract' },
  { id: 'bi-loop', label: 'Loop drainage against incision and drainage of skin abscesses: systematic review 2020', year: 2020, url: 'https://pesquisa.bvsalud.org/sms/resource/pt/mdl-33037713', note: 'abstract' },
  { id: 'bi-usmeta', label: 'Point-of-care ultrasound for skin abscess: systematic review 2020', year: 2020, url: 'https://read.qxmd.com/read/32081383/', note: 'abstract' },
  { id: 'bi-uslook', label: 'Ultrasound of skin and soft tissue infection: open review, PMC6170135', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6170135' },
  { id: 'bi-aliem', label: 'Chiang E. PEM POCUS series: soft tissue ultrasound. ALiEM', year: 2021, url: 'https://www.aliem.com/pem-pocus-series-soft-tissue-ultrasound/', note: 'read on the author page' },
  { id: 'bi-cpsorbit', label: 'Canadian Paediatric Society: Preseptal and orbital cellulitis in children', year: 2025, url: 'https://cps.ca/en/documents/position/preseptal-orbital-cellulitis' },
  { id: 'bi-bites23', label: 'Dog and cat bites: rapid evidence review. Am Fam Physician 2023', year: 2023, url: 'https://www.aafp.org/pubs/afp/issues/2023/1100/dog-cat-bites.html' },
  { id: 'bi-bites14', label: 'Ellis R, Ellis C. Dog and cat bites. Am Fam Physician 2014', year: 2014, url: 'https://www.aafp.org/pubs/afp/issues/2014/0815/p239.html' },
  { id: 'bi-closure18', label: 'Primary closure of animal bites. Am Fam Physician 2018', year: 2018, url: 'https://aafp.org/afp/2018/0501/od2.html' },
  { id: 'bi-human', label: 'Merck Manual Professional: Human and mammal bites', year: 2025, url: 'https://www.merckmanuals.com/en-ca/professional/injuries-poisoning/bites-and-stings/human-and-mammal-bites' },
  { id: 'bi-paron17', label: 'Leggit JC. Acute and chronic paronychia. Am Fam Physician 2017', year: 2017, url: 'https://www.aafp.org/afp/2017/0701/p44' },
  { id: 'bi-vibrio', label: 'CDC: Clinical overview of vibriosis', year: 2025, url: 'https://cdc.gov/vibrio/hcp/clinical-overview/index.html' },
  { id: 'bi-ecthymag', label: 'Vaiman M and others. Ecthyma gangrenosum and ecthyma-like lesions: review of 167 cases. Eur J Clin Microbiol Infect Dis 2015', year: 2015, url: 'https://pubmed.ncbi.nlm.nih.gov/25407372/', note: 'abstract' },
  { id: 'bi-catscr', label: 'Klotz SA and others. Cat-scratch disease. Am Fam Physician 2011', year: 2011, url: 'https://www.aafp.org/pubs/afp/issues/2011/0115/p152.html' },
  { id: 'bi-lyme20', label: 'Lantos PM and others. IDSA, AAN and ACR 2020 guidelines for Lyme disease. Clin Infect Dis 2021', year: 2021, url: 'https://academic.oup.com/cid/article/72/1/e1/5899116' },
  { id: 'bi-emreview', label: 'Tibbles CD, Edlow JA. Does this patient have erythema migrans? JAMA 2007', year: 2007, url: 'https://pubmed.ncbi.nlm.nih.gov/17579230/', note: 'abstract' },
  { id: 'bi-emphoto', label: 'Erythema migrans photographed by patients in Maryland and Delaware, PMC9687974', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9687974' },
  { id: 'bi-cdclyme', label: 'CDC: Signs and symptoms of untreated Lyme disease', year: 2025, url: 'https://www.cdc.gov/lyme/signs-symptoms/' },
  { id: 'bi-lymesero', label: 'Two-tier serology by stage of Lyme disease, table 3, PMC5399943', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5399943/table/T3' },
  { id: 'bi-lymerace', label: 'Lyme disease presentation in Black and White patients, PMC10679418', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10679418/', note: 'abstract' },
  { id: 'bi-stari', label: 'CDC: About southern tick-associated rash illness', year: 2025, url: 'https://www.cdc.gov/stari/about/index.html' },
  { id: 'bi-alphagal', label: 'CDC: Symptoms of alpha-gal syndrome', year: 2025, url: 'https://www.cdc.gov/alpha-gal-syndrome/signs-symptoms/' },
  { id: 'bi-tickmmwr', label: 'Biggs HM and others. Diagnosis and management of tickborne rickettsial diseases. MMWR Recomm Rep 2016', year: 2016, url: 'https://www.cdc.gov/mmwr/volumes/65/rr/rr6502a1.htm' },
  { id: 'bi-cdcrmsf', label: 'CDC: Clinical care of Rocky Mountain spotted fever', year: 2025, url: 'https://www.cdc.gov/rocky-mountain-spotted-fever/hcp/clinical-care/' },
  { id: 'bi-arizona', label: 'Regan JJ and others. Risk factors for fatal outcome from Rocky Mountain spotted fever in Arizona, 2002 to 2011. Clin Infect Dis 2015', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4706357' },
  { id: 'bi-tular', label: 'CDC: Clinical care of tularemia', year: 2025, url: 'https://cdc.gov/tularemia/hcp/clinical-care/index.html' },
  { id: 'bi-syphcdc', label: 'CDC STI treatment guidelines 2021: Primary and secondary syphilis', year: 2021, url: 'https://www.cdc.gov/std/treatment-guidelines/p-and-s-syphilis.htm' },
  { id: 'bi-syph20', label: 'Ricco J, Westby A. Syphilis: far from ancient history. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0715/p91.html' },
  { id: 'bi-syph12', label: 'Mattei PL and others. Syphilis: a reemerging infection. Am Fam Physician 2012', year: 2012, url: 'https://www.aafp.org/pubs/afp/issues/2012/0901/p433.html' },
  { id: 'bi-syphskin', label: 'Baughn RE, Musher DM. Secondary syphilitic lesions. Clin Microbiol Rev 2005', year: 2005, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC544174' },
  { id: 'bi-syphlab', label: 'Papp JR and others. CDC laboratory recommendations for syphilis testing. MMWR Recomm Rep 2024', year: 2024, url: 'https://www.cdc.gov/mmwr/volumes/73/rr/rr7301a1.htm' },
  { id: 'bi-bicillin', label: 'CDC: Bicillin L-A supply updates, April 2026', year: 2026, url: 'https://cdc.gov/nchhstp/whats-new/bicillin-updates.html' },
  { id: 'bi-hrsa25', label: "National Hansen's Disease Program: Guide to the management of Hansen's disease, 2025", year: 2025, url: 'https://www.hrsa.gov/sites/default/files/hrsa/hansens-disease/hansens-disease-guide-management.pdf' },
  { id: 'bi-cdclep', label: "CDC: Clinical overview of Hansen's disease (leprosy)", year: 2025, url: 'https://www.cdc.gov/leprosy/hcp/clinical-overview/' },
  { id: 'bi-uflep', label: "University of Florida: Hansen's disease in Florida, March 2026", year: 2026, url: 'https://epi.ufl.edu/2026/03/16/hansens-disease-or-leprosy-in-florida-what-to-know/' },
  { id: 'bi-leish', label: 'CDC Yellow Book: Cutaneous leishmaniasis', year: 2025, url: 'https://www.cdc.gov/yellow-book/hcp/travel-associated-infections-diseases/leishmaniasis.html' },
  { id: 'bi-miltef', label: 'FDA label: Impavido (miltefosine), DailyMed', year: 2024, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=bcb387ac-2e90-4f5e-94b2-d3635190678e' },
  { id: 'bi-marinum', label: 'Mycobacterium marinum skin infection: open review, PMC10384600', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10384600' },
  { id: 'bi-buruli', label: 'Phillips RO and others. Rifampicin and clarithromycin versus rifampicin and streptomycin for Buruli ulcer. Lancet 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7181188' },
  { id: 'bi-whoburuli', label: 'WHO fact sheet: Buruli ulcer', year: 2026, url: 'https://www.who.int/en/news-room/fact-sheets/detail/buruli-ulcer-(mycobacterium-ulcerans-infection)' },
  { id: 'bi-skintb', label: 'Cutaneous tuberculosis: clinical features, diagnosis and treatment, PMC6077618', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6077618' },
  { id: 'bi-anthrax', label: 'CDC: Clinical overview of anthrax', year: 2025, url: 'https://www.cdc.gov/anthrax/hcp/clinical-overview/' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spread = (c: CaseFile, n: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) });
const spreadAll = (list: CaseFile[]) => list.map(spread);
const NOT_CONFIRMED: string[] = [
  'IDSA skin infection guideline 2014: still the current IDSA text; it was read in part. No newer IDSA text was found in December 2026.',
  'AAFP skin infection review of May 2026: only the open preview was read (recurrence up to 29%, 5 days, ultrasound, compression).',
  'Scalded skin: that the fluid of an intact blister grows nothing, while bullous impetigo grows staph, is standard teaching that follows from the mechanism; no count was checked.',
  'Scalded skin tool: the toxin curves show direction only. Desmoglein amounts per layer are drawn, not measured.',
  'PATCH I and the compression trial were read as a summary and an abstract.',
  'Loop drainage, ultrasound accuracy, blood culture yield and ecthyma gangrenosum figures come from abstracts.',
  'Erythema migrans: central clearing in 19% and a single lesion in 81% come from an abstract. Growth in the tool is a straight line through one published point (median 9 cm at 5.5 days).',
  'Lyme disease on dark skin: the longer delay to care (16.3 against 4.0 days) did not reach statistical significance (p = 0.062).',
  'RMSF tool: platelet and sodium curves are drawn; only death by treatment day is counted data, from small groups in Arizona.',
  'Buruli ulcer: the undermined edge is standard teaching; the WHO page read does not describe it.',
  'Pediatric doses here follow one children\'s hospital guideline (Vanderbilt, April 2026) and IDSA 2014; the Red Book was not opened. Other hospitals split cephalexin into 3 or 4 doses and set other maximums.',
  'Shape of the serology curves and the platelet and sodium curves in the tools: drawn from the usual course, not data.',
  'Late latent syphilis (three weekly injections) and the 30-day watch after a tick bite are standard CDC and IDSA advice; the page for latent syphilis was not opened.',
  'Black sore after hides or livestock (anthrax): the wide swelling around it is standard teaching; the CDC page read gives the painless black sore and the timing.',
];

/* ─────────────────────────── 1. impetigo, folliculitis, scalded skin ─────────────────────────── */
const IM = 'impetigo-ssss';
const T1: Topic = {
  id: IM, name: 'Impetigo, folliculitis and scalded skin', short: 'Impetigo', pillar: 'infection', hue: 40, icon: 'Droplets',
  oneLiner: 'Staph and strep in the top millimeter: honey crusts, loose blisters, plugged hairs, and a toxin that peels a baby.',
  bigIdeas: [
    'Depth names the disease: corneum (impetigo), through the epidermis (ecthyma), the hair (folliculitis, furuncle), the dermis and fat (next page).',
    'Bullous impetigo and scalded skin are the same toxin. In impetigo it works where the germ sits; in scalded skin it travels by blood.',
    'The toxin cuts desmoglein 1. Mouth lining holds with desmoglein 3, so a clean mouth points to scalded skin and a raw one to SJS/TEN.',
    'Few patches: mupirocin ointment. Many patches, an outbreak or an ulcer: a pill for strep and staph.',
    'On dark skin look for the crust, the wet collarette and the pale or dark mark it leaves. Erythema reads violet, gray or brown.',
    'Pustules are not always staph: ask about the hot tub, the razor, months of acne antibiotics, itch and HIV.',
  ],
  tools: ['ssss-lab', 'impetigo-care', 'follicle-finder'],
  facts: [
    fact('Words you need', ['bi-afpimp26', 'bi-idsa14', 'bi-follic', 'bi-ssss24'], '- Impetigo: infection of the outermost epidermis by S. aureus, group A strep or both.\n- Ecthyma: the same germs through the epidermis into the dermis; a punched-out sore under a thick crust that scars.\n- Folliculitis: a pustule at the mouth of a hair. Furuncle (boil): pus around the whole hair, down into the fat. Carbuncle: several boils joined under the skin.\n- Exfoliative toxins A and B: staph enzymes that cut desmoglein 1.\n- Desmoglein: the protein glue between keratinocytes.\n- Nikolsky sign: gentle sideways rubbing peels normal-looking skin.\n- Decolonization: clearing staph from nose and skin of someone who carries it.'),
    fact('Nonbullous impetigo: 70% of cases', ['bi-afpimp26', 'bi-afpimp14', 'bi-soc'], 'A small vesicle breaks within hours and dries to a honey-colored crust on a moist, thin erosion. Around nose and mouth, then arms and legs; it follows bites, scratches and eczema.\n- Peak age 2 to 5 years, over 3 million US cases a year.\n- Spreads by fingers and towels; satellites appear near the first patch.\n- Dark skin: the rim is violet-brown rather than pink, crusts look amber to dark brown, and pale or dark marks stay for weeks. It does not scar.\n- Untreated it clears in 2 to 3 weeks.'),
    fact('Bullous impetigo: 30%', ['bi-afpimp26', 'bi-ssss21', 'bi-ssss24'], 'Always S. aureus with toxin at the site. Loose blisters of 1 to several cm on normal-looking skin turn cloudy, collapse, and leave a shiny erosion with a rim of scale, like the ring left by a wet glass.\n- Babies: diaper area, armpits, neck folds. Any age is possible.\n- Smear or culture of the fluid grows staph.\n- In the first month of life a single blister means a full look at the baby: see [[newborn-blisters]].'),
    fact('Ecthyma', ['bi-idsa14', 'bi-afpimp14'], 'One or a few coin-sized ulcers with a thick, stuck, gray-yellow crust and a firm rim, mostly on shins and ankles. Lift the crust and you see a hole, not an erosion.\n- Swab under the crust.\n- Ointment does not reach it: oral cephalexin, or dicloxacillin, for 7 days; penicillin only if strep alone grows.\n- It leaves a scar; say so on day 1.\n- Do not confuse it with ecthyma gangrenosum, a black-centered sore of blood vessel invasion in neutropenia.'),
    fact('Impetigo: when ointment, when a pill', ['bi-idsa14', 'bi-afpimp26', 'bi-afpimp14', 'bi-vandy26'], 'Ointment for a few patches, after soaking off the soft crust: mupirocin 2% for 5 days. IDSA gives it twice a day, the older label and many hospitals 3 times a day.\nA pill when patches are many, in an outbreak, in ecthyma, or with no gain after 3 to 5 days:\n- Adult: cephalexin 250 mg 4 times a day for 7 days.\n- Child: cephalexin 16 mg/kg per dose every 8 hours, 500 mg at most (IDSA: 25 to 50 mg/kg/day in 3 or 4 doses).\n- MRSA: clindamycin 10 mg/kg every 8 hours in children, 450 mg at most; 300 to 400 mg 4 times a day in adults.\n- TMP-SMX is unreliable for strep: use it on a staph culture.', { varies: true }),
    fact('Which ointments are left', ['bi-afpimp26', 'bi-afpimp14'], '- Mupirocin 2% ointment: first choice, labeled from 2 months.\n- Retapamulin 1%: twice a day for 5 days, from 9 months, on no more than 100 cm² (2% of body surface in a child).\n- Ozenoxacin 1% (Xepi): discontinued in the US as of September 2025.\n- Nonprescription triple antibiotic and disinfectants: weaker, and they sensitize ([[contact-dermatitis]]).', { updated: 'Updated 2025' }),
    fact('School, spread, kidneys', ['bi-afpimp26', 'bi-afpimp14'], '- Back to school or daycare 12 to 24 hours after the first dose, sores covered.\n- Cut nails, wash hands, own towel and washcloth, wash linens.\n- Poststreptococcal glomerulonephritis follows up to 5% of nonbullous cases. Antibiotics have not been shown to prevent it, so tell the family: dark urine or a puffy face in the next weeks means urine and blood pressure the same day.'),
    fact('Scalded skin syndrome: how it runs', ['bi-ssss24', 'bi-ssss21'], 'Mostly under 6 years. A small staph focus (nose, eye, navel, circumcision) feeds toxin into the blood.\n- Day 0 to 1: fever, irritability, sore skin that hurts to touch, erythema that starts in the folds and on the face. On dark skin: dusky, warm, tender skin.\n- Day 1 to 2: wrinkled sheets peel in neck, armpits, groin; Nikolsky positive; furrows and crusts radiate from eyes, nose and mouth.\n- The mouth stays clean, because desmoglein 3 holds it.\n- Healing within 2 weeks without scars, because the split is under the granular layer.'),
    fact('Why newborns, and why adults with kidney failure', ['bi-ssss24', 'bi-ssss21'], 'Kidneys clear the toxin and antibodies neutralize it. The newborn has neither ready; an adult with kidney failure or weak immunity loses both.\n- Deaths: under 5% of children, up to 60% of adults.\n- Blood cultures: usually negative in children, positive in most adults. An adult has bacteremia until shown otherwise.'),
    fact('Scalded skin: treatment', ['bi-vandy26', 'bi-ssss21', 'bi-ssssabx'], 'Admit. Culture nose, throat, eyes and any pus; the peeled skin is not where the germ lives.\n- Cefazolin 25 mg/kg IV every 8 hours (2 g at most) or nafcillin 35 mg/kg every 6 hours (2 g at most). Then cephalexin by mouth, 10 days in all.\n- MRSA likely, or very ill: vancomycin.\n- Clindamycin: hospitals differ. In 828 US children, regimens with and without it gave the same stay (median 2 days) and returns (1.1%).\n- Petrolatum and nonstick dressings, lift instead of rub, warmth, fluids, opioid or acetaminophen for pain.\n- Avoid ibuprofen (kidneys) and silver sulfadiazine. Steroids have no place.', { varies: true }),
    fact('Folliculitis: match the clue', ['bi-follic', 'bi-malass', 'bi-gramneg', 'bi-eosin', 'bi-pfb'], '- Staph: scattered yellow pustules. Benzoyl peroxide 5% wash 5 to 7 days, or topical clindamycin or mupirocin; cephalexin if extensive.\n- Hot tub (Pseudomonas): 6 hours to 5 days after the water, worst under the swimsuit. Clears alone.\n- Malassezia: same-sized, itchy (80%) bumps on back and chest, no comedones. Itraconazole 200 mg daily for 1 to 2 weeks in adults, or a ketoconazole wash.\n- Gram-negative: acne that flares after 3 to 6 months of tetracycline. Isotretinoin 0.5 to 1 mg/kg daily for 4 to 5 months.\n- Eosinophilic: fierce itch on face, neck and scalp with a CD4 count under 250. Treat the HIV.\n- Razor bumps: curved hairs pierce the skin, reported in 45 to 83% of Black US recruits. Stop shaving about 12 weeks, then clippers that leave 1 mm; 1064 nm Nd:YAG laser for lasting cure on dark skin.'),
    fact('Boils again and again', ['bi-idsa14', 'bi-clear19'], 'Drain and culture. For repeated S. aureus infection IDSA suggests 5 days of mupirocin in the nose twice a day, a daily chlorhexidine wash, and daily washing of towels, sheets and clothes. Treat household carriers when infections go around the house.\nIn MRSA carriers leaving hospital, 5 days of nose and skin care twice a month for 6 months cut infections from 9.2 to 6.3% (hazard ratio 0.70, 95% CI 0.52 to 0.96; 30 treated to spare one).\nLumps only in armpits and groin with tunnels are [[hidradenitis]].'),
    fact('Three germs of warm, wet skin', ['bi-erythrasma', 'bi-pitted', 'bi-perianal'], '- Erythrasma (Corynebacterium minutissimum): flat brown, finely scaly patches in groin, armpit or toe webs, no advancing edge. Wood lamp: coral pink. Topical clindamycin or erythromycin; if wide, one dose of clarithromycin 1 g in adults.\n- Pitted keratolysis: 1 to 7 mm pits on the weight-bearing sole, bad smell. Topical clindamycin, erythromycin or benzoyl peroxide and dry socks; clears within 3 weeks. Pills do not help.\n- Perianal strep: a sharp, bright, sore ring around the anus of a young child who holds stool. Rapid strep swab, then oral penicillin or amoxicillin; see [[diaper-rash]].'),
  ],
  traps: [
    'Calling a peeling febrile child SJS/TEN without looking in the mouth.',
    'Culturing the peeled skin in scalded skin syndrome. The focus is in the nose, eye, navel or a wound.',
    'Treating impetigo with TMP-SMX alone: strep escapes.',
    'Ointment on ecthyma, or on 15 patches.',
    'Promising the family that antibiotics rule out nephritis.',
    'A third month of doxycycline for itchy, same-sized chest bumps. Think Malassezia.',
  ],
};
const Q1: Question[] = [
  Q(IM, 1, 1, ['bi-afpimp26', 'bi-idsa14'], 'A 4-year-old boy with dark brown skin has three amber crusts below his left nostril, each 1 cm wide on a moist violet-brown base. He is well and has no other patches. What is the best treatment?', ['Oral cephalexin 4 times a day for 7 days', 'Mupirocin 2% ointment for 5 days', 'Oral TMP-SMX for 7 days', 'Hydrocortisone 1% cream', 'Oral acyclovir for 5 days'], 'Three patches of nonbullous impetigo in a well child do as well with mupirocin as with a pill. Oral cephalexin is for many patches, outbreaks, ecthyma or no response in 3 to 5 days. TMP-SMX is unreliable against strep, and grouped punched-out erosions, not honey crusts, would suggest herpes.'),
  Q(IM, 2, 3, ['bi-ssss24', 'bi-ssss21'], 'A 2-year-old girl has fever, screams when lifted, and has peeling in the neck and armpits with crusted furrows around mouth and eyes. Her lips crack but the inside of the mouth is normal. What explains the normal mouth?', ['The toxin is destroyed by saliva', 'Mucosa has no desmosomes at all', 'The split lies below the basement membrane', 'Desmoglein 3 holds the mucosa together', 'Antibody blocks the toxin in the mouth'], 'Exfoliative toxin cuts desmoglein 1 only. Mouth lining relies on desmoglein 3, so it stays whole. Mucosa does have desmosomes, and the split in the skin is high, under the granular layer, not below the basement membrane.'),
  Q(IM, 3, 0, ['bi-ssss21', 'bi-vandy26'], 'The same girl weighs 12 kg. MRSA is uncommon in your hospital. Which first treatment fits?', ['Cefazolin 300 mg IV every 8 hours', 'Prednisolone 24 mg by mouth daily for 5 days', 'Mupirocin on all peeled skin', 'Ceftriaxone 600 mg IM once', 'Silver sulfadiazine under gauze'], 'Scalded skin needs an IV antistaphylococcal beta-lactam: cefazolin 25 mg/kg is 300 mg. Steroids do not help. Mupirocin and silver sulfadiazine treat the raw surface, not the distant focus, and silver is absorbed through it. Ceftriaxone is a weaker staph drug and one dose is not a course.'),
  Q(IM, 4, 4, ['bi-ssss21', 'bi-ssss24'], 'A 67-year-old man on dialysis has sheets of superficial peeling and a clean mouth. Biopsy shows a split under the granular layer. What must you assume that you would not assume in a toddler?', ['A new drug is the cause', 'He will scar when it heals', 'The toxin is from group A strep', 'His mucosa will peel within a day', 'Staph is in his blood right now'], 'Most adults with scalded skin have positive blood cultures and up to 60% die, while children usually have a small local focus and negative cultures. The high split heals without scars and spares the mouth. A drug cause belongs to TEN, whose split is at the junction with a dead epidermis.'),
  Q(IM, 5, 2, ['bi-follic'], 'Two days after a hotel weekend, a 9-year-old girl and her mother have itchy follicular papules and pustules, thickest under their swimsuits. Both feel well. What do you advise?', ['Ciprofloxacin for both, 7 days', 'Permethrin 5% cream for the whole family', 'No drug; tell the hotel to treat the tub', 'Cephalexin until the culture is back', 'Itraconazole 200 mg daily for a week'], 'Pseudomonas folliculitis starts 6 hours to 5 days after a badly chlorinated tub and clears without treatment in healthy people. The useful act is to have the water treated. Ciprofloxacin is kept for fever or weak defenses. Scabies would favor finger webs and burrows, and does not start in 2 days.'),
  Q(IM, 6, 1, ['bi-malass', 'bi-gramneg'], 'A 17-year-old with brown skin has taken doxycycline for acne for 5 months. His chest and upper back now carry dozens of itchy 2 mm papules and pustules, all alike. There are no comedones among them. KOH shows many budding yeasts. What helps most?', ['Double the doxycycline dose', 'Stop doxycycline and treat the yeast', 'Start oral prednisone for the itch', 'Switch to minocycline for 3 more months', 'Add topical clindamycin alone'], 'Itch, uniform bumps, no comedones and a long antibiotic course point to Malassezia folliculitis, and the KOH confirms it. Antibiotics feed it by clearing bacteria, so more tetracycline or clindamycin makes it worse. Gram-negative folliculitis also follows long antibiotics but shows larger pustules around the nose and grows on bacterial culture.'),
  Q(IM, 7, 0, ['bi-afpimp14', 'bi-afpimp26'], 'A mother asks whether finishing cephalexin for her son\'s impetigo guarantees that his kidneys are safe. What is the most accurate answer?', ['No; call the same day for dark urine or a puffy face', 'Yes, if he takes all the doses', 'Yes, because impetigo never affects the kidneys at all', 'No, so he needs penicillin for a month', 'Only an antistreptolysin titer can tell'], 'Glomerulonephritis follows up to 5% of nonbullous impetigo, and no data show that antibiotics prevent it. The family needs the warning signs. Long penicillin prevents recurrent rheumatic fever, a different disease, and a titer does not predict who will get nephritis.'),
];
const F1 = FC(IM, [
  ['Nonbullous impetigo in one sentence', 'Honey-colored crusts on moist, thin erosions, mostly around nose and mouth, in a child of 2 to 5 years.'],
  ['What does exfoliative toxin cut?', 'Desmoglein 1, in the upper epidermis.'],
  ['Bullous impetigo against scalded skin', 'Same toxin. Impetigo: germ and toxin on the spot, fluid grows staph. Scalded skin: toxin by blood, blister fluid grows nothing.'],
  ['Scalded skin against SJS/TEN: three bedside differences', 'Scalded skin: clean mouth, thin wrinkled peel, child under 6. SJS/TEN: raw mouth, full-thickness dusky skin, a drug in the last weeks.'],
  ['Ecthyma', 'Impetigo that has gone through the epidermis: a punched-out ulcer under a thick crust. Needs a pill, leaves a scar.'],
  ['Cephalexin for a child with impetigo', '16 mg/kg per dose every 8 hours, 500 mg at most (IDSA: 25 to 50 mg/kg/day in 3 or 4 doses).'],
  ['Back to school with impetigo', '12 to 24 hours after the first antibiotic dose, sores covered.'],
  ['Hot tub folliculitis: timing, germ, treatment', '6 hours to 5 days after the water; Pseudomonas aeruginosa; none in healthy people.'],
  ['Coral-pink fluorescence in a groin patch', 'Erythrasma, Corynebacterium minutissimum.'],
  ['Staph decolonization', 'Mupirocin in the nose twice a day and a daily chlorhexidine wash for 5 days, with daily washing of towels and sheets.'],
]);
const C1: CaseFile[] = [
  { id: 'case-impetigo-ssss-1', topic: IM, title: 'She will not let anyone hold her', setting: 'Emergency department, girl of 14 months, 10 kg', src: ['bi-ssss24', 'bi-ssss21', 'bi-vandy26', 'bi-ssssabx'], takeaway: 'Tender skin first, thin peeling in the folds, crusted furrows around the mouth and a clean inside: scalded skin. Find the focus, cefazolin, gentle hands, no steroid.',
    steps: [
      { prompt: 'Runny nose for 3 days. Since this morning she cries when touched. Her dark brown skin looks dusky and feels hot in neck, armpits and groin.', data: [{ label: 'Temperature', value: '38.9 °C', flag: 'high' }, { label: 'Heart rate', value: '165/min', flag: 'high' }, { label: 'Capillary refill', value: '2 seconds' }], choices: [
        { text: 'Rub the skin gently beside a dusky area, look in the mouth', correct: true, feedback: 'Two free tests that split the list: Nikolsky and mucosa.' },
        { text: 'Take a skin biopsy from the armpit before anything else', feedback: 'It can show the split level, but the bedside answers most of it and the biopsy hurts and takes time.' },
        { text: 'Diagnose sunburn and send home', feedback: 'Folds are the places the sun does not reach.' },
        { text: 'Start prednisolone for a drug rash', feedback: 'No drug was given, and steroids harm if this is staph.' }] },
      { prompt: 'The top layer slides off and leaves a moist, shiny surface. Yellow crusts radiate from the corners of the mouth. Inside the mouth all is normal.', choices: [
        { text: 'Toxic epidermal necrolysis', feedback: 'It needs a raw mucosa and dead, full-thickness skin, and nearly always a drug.' },
        { text: 'Kawasaki disease', feedback: 'It peels at the fingertips in week 2 to 3, without a Nikolsky sign.' },
        { text: 'Staphylococcal scalded skin syndrome', correct: true, feedback: 'Tender dusky skin, thin peel in folds, furrows around the mouth, clean mucosa.' },
        { text: 'Pemphigus foliaceus', feedback: 'Same target protein, by antibody instead of toxin. It is slow, crusted and not febrile.' }] },
      { prompt: 'Where do you take cultures?', choices: [
        { text: 'Peeled skin of the neck', feedback: 'You will grow bystanders. The toxin arrived there by blood.' },
        { text: 'Nose, throat, eyes and any pus, plus blood', correct: true, feedback: 'The focus is small and often in the nose or eye. Blood is usually negative in children.' },
        { text: 'Only the fluid of a blister that is still intact', feedback: 'It is expected to grow nothing in scalded skin.' },
        { text: 'None; treat blind', feedback: 'You want the germ in case it is MRSA.' }] },
      { prompt: 'She drinks little. Which order set?', choices: [
        { text: 'Cefazolin 250 mg IV every 8 hours, fluids, petrolatum', correct: true, feedback: '25 mg/kg for 10 kg. Vancomycin joins if MRSA is likely or she looks septic.' },
        { text: 'Oral cephalexin and home', feedback: 'She is febrile, in pain and losing fluid through her skin.' },
        { text: 'IVIG for 3 days and transfer to a burn unit for skin grafts', feedback: 'The split is so high that the skin heals by itself within 2 weeks.' },
        { text: 'Cefazolin plus silver sulfadiazine dressings', feedback: 'Silver is absorbed through raw skin of a small child. Use petrolatum.' }] },
      { prompt: 'The nurse asks which pain drug to avoid.', choices: [
        { text: 'Acetaminophen', feedback: 'It is fine at the usual dose.' },
        { text: 'Ibuprofen', correct: true, feedback: 'The kidney clears the toxin. Do not add a drug that lowers its blood flow in a dry child.' },
        { text: 'Oxycodone', feedback: 'It may be needed for dressing changes, with monitoring.' },
        { text: 'Oral sucrose', feedback: 'Harmless, and useful for the smallest babies.' }] },
      { prompt: 'Day 3: no new peeling, no fever, drinking. The nose grew MSSA. Next?', choices: [
        { text: 'Keep her for two weeks of IV treatment', feedback: 'Children usually leave after about 2 days.' },
        { text: 'Stop all antibiotics today', feedback: 'The usual course is 10 days in all.' },
        { text: 'Add clindamycin for toxin', feedback: 'She is getting better. In 828 children it did not shorten the stay.' },
        { text: 'Home on oral cephalexin, 10 days in all', correct: true, feedback: '16 mg/kg is 160 mg every 8 hours. Tell the parents about flaking for 1 to 2 weeks and no scars.' }] },
    ] },
  { id: 'case-impetigo-ssss-2', topic: IM, title: 'Half the wrestling team', setting: 'School clinic, boy of 15 years, 62 kg', src: ['bi-idsa14', 'bi-afpimp26', 'bi-afpimp14', 'bi-follic'], takeaway: 'Many patches or an outbreak: a pill, not ointment. Culture, cover, and wash the gear.',
    steps: [
      { prompt: 'He has 12 crusted patches on face, neck and forearms, 5 to 20 mm. His skin is light brown; the older spots have left dark marks. Four teammates have the same.', choices: [
        { text: 'Grouped herpes of wrestlers', feedback: 'Think of it: grouped small punched-out erosions on one side, pain, fever. These are spread-out honey crusts.' },
        { text: 'Tinea corporis', feedback: 'Rings with a scaly edge that grow over weeks.' },
        { text: 'Nonbullous impetigo', correct: true, feedback: 'Honey crusts on moist erosions, satellites, close contact.' },
        { text: 'Pityriasis rosea', feedback: 'Dry oval patches on the trunk, not crusts.' }] },
      { prompt: 'How do you treat him?', choices: [
        { text: 'Mupirocin 2% ointment on each patch twice a day', feedback: 'Twelve patches and an outbreak are both reasons for a pill.' },
        { text: 'Cephalexin 250 mg by mouth 4 times a day', correct: true, feedback: 'IDSA adult dose for 7 days. Take a culture first because this is an outbreak.' },
        { text: 'TMP-SMX alone', feedback: 'It may miss group A strep.' },
        { text: 'Amoxicillin 500 mg twice a day', feedback: 'Most S. aureus destroys amoxicillin.' }] },
      { prompt: 'The culture grows MRSA (clindamycin sensitive) and group A strep. He is no better on day 4.', data: [{ label: 'Temperature', value: '36.9 °C' }, { label: 'New patches', value: '3', flag: 'high' }], choices: [
        { text: 'Switch to clindamycin', correct: true, feedback: 'One drug for both germs: 300 to 400 mg 4 times a day.' },
        { text: 'Double the cephalexin', feedback: 'MRSA resists it at any dose.' },
        { text: 'Switch to TMP-SMX alone', feedback: 'Good for the MRSA, unreliable for the strep.' },
        { text: 'Add rifampin to cephalexin', feedback: 'Rifampin breeds resistance and has no place here.' }] },
      { prompt: 'His coach asks when he may train.', choices: [
        { text: 'When every mark has faded', feedback: 'Pigment stays for weeks and is not infection.' },
        { text: 'Tomorrow, with the patches left open to the air to dry', feedback: 'School can be fine after 12 to 24 hours, skin contact on the mat is another matter.' },
        { text: 'After a negative nasal swab', feedback: 'Carriage does not decide this.' },
        { text: 'When crusts are dry and no new ones come; clean mats', correct: true, feedback: 'Sports bodies set the exact hours of treatment and lesion rules; check yours. No shared towels or razors.' }] },
      { prompt: 'Two weeks later his urine is cola-colored and his eyelids are puffy.', data: [{ label: 'Blood pressure', value: '148/94 mmHg', flag: 'high' }, { label: 'Urine blood', value: '3+', flag: 'high' }], choices: [
        { text: 'Clindamycin rash', feedback: 'It does not cause hypertension with hematuria.' },
        { text: 'Poststreptococcal glomerulonephritis', correct: true, feedback: 'Up to 5% after nonbullous impetigo, treated or not. Creatinine, C3 and blood pressure care today.' },
        { text: 'Cystitis', feedback: 'It does not swell the eyelids or raise the blood pressure.' },
        { text: 'Dehydration and muscle breakdown after training', feedback: 'It darkens urine but gives no 3+ blood with hypertension.' }] },
    ] },
];

/* ─────────────────────────── 2. cellulitis, abscess, bites ─────────────────────────── */
const CE = 'cellulitis';
const T2: Topic = {
  id: CE, name: 'Cellulitis, abscess and bites', short: 'Cellulitis', pillar: 'infection', hue: 355, icon: 'Thermometer',
  oneLiner: 'Pus or no pus decides the germ and the drug. Pain out of proportion decides who goes to the operating room.',
  bigIdeas: [
    'No pus: strep, so cephalexin. Pus: staph, so a blade, then an MRSA drug.',
    'Both legs at once is almost never cellulitis. Three of ten leg "cellulitis" diagnoses are wrong.',
    'On dark skin compare sides with your hand: warmth, taut shine, large pores and tenderness show what color hides.',
    'Five days are enough if it is better by day 5. The edge often spreads for the first day on the right drug.',
    'A bite is about the tooth: cat teeth and clenched fists inject germs into joints. Cephalexin misses Pasteurella.',
    'An eye that hurts to move, is stuck, bulges or sees worse means the infection is behind the septum.',
  ],
  tools: ['cellulitis-engine', 'pocus-skin', 'bite-planner'],
  facts: [
    fact('Words you need', ['bi-erysip', 'bi-idsa14', 'bi-paron17', 'bi-cpsorbit'], '- Cellulitis: spreading infection of the deeper dermis and the fat, without pus to drain.\n- Erysipelas: the superficial form, in the upper dermis and its lymph vessels; raised, sharply edged.\n- Abscess: a pocket of pus in dermis or fat.\n- Purulent infection: abscess, boil, carbuncle, or cellulitis draining pus.\n- SIRS signs: temperature over 38 or under 36 °C, heart rate over 90/min, respiratory rate over 24/min, white cells over 12,000 or under 4,000/µL (adult limits).\n- Paronychia: infection of the nail fold. Felon: abscess in the closed pad of the fingertip.\n- Preseptal: in the lid, in front of the orbital septum. Orbital: behind it.'),
    fact('How it looks, light and dark', ['bi-soc', 'bi-erysip'], 'One limb or one cheek: warm, swollen, tender, with an edge that moves over hours. Look for the door: toe webs, a scratch, an ulcer.\n- Light skin: pink to bright erythema.\n- Dark skin: violet, brown or gray, or no color change at all. Use the back of your hand, side light, and the taut, shiny skin with prominent pores.\n- Erysipelas: high fever and chills first, then a plaque with a step you can feel, on leg or face.\n- Lymphangitis: a tender line toward the node.'),
    fact('What is not cellulitis', ['bi-weng17', 'bi-alt70', 'bi-afpssti26'], 'In 259 patients admitted from the emergency department with leg cellulitis, 30.5% had something else, mostly venous disease.\n- Both sides: stasis dermatitis, lymphedema, heart failure.\n- Itch rather than pain: contact dermatitis or an insect bite reaction.\n- A firm, tender inner calf for months: lipodermatosclerosis.\n- Deep vein thrombosis, gout and shingles before its blisters.\nALT-70 adds up asymmetry 3, age 70 or more 2, white cells 10,000 or more 1, heart rate 90 or more 1. 0 to 2: 83% something else. 5 to 7: 82% cellulitis. Practice it in [[other-eczema]].'),
    fact('No pus: treat strep', ['bi-idsa14', 'bi-moran17', 'bi-vandy26'], '- Adult: cephalexin 500 mg 4 times a day.\n- Child: cephalexin 16 mg/kg per dose every 8 hours, 500 mg at most.\n- Severe penicillin allergy: clindamycin, 300 to 450 mg 3 times a day in adults, 10 mg/kg every 8 hours in children, 600 mg at most.\n- IV: cefazolin 1 g every 8 hours in adults, 25 mg/kg every 8 hours in children, 2 g at most.\nMRSA cover is not routine: in the 2017 trial cephalexin plus TMP-SMX cured 83.5% and cephalexin alone 85.5% (difference -2.0 points, 95% CI -9.7 to 5.7). Add it for a needle or other penetrating wound, MRSA elsewhere or in the nose, drug injection, or SIRS.'),
    fact('Days, and what to expect', ['bi-idsa14', 'bi-response', 'bi-afpssti26'], '- 5 days; go on only if it is not clearly better.\n- Spread stops within a day in 55% and the response is clear by day 3 in 90%. Changing the drug on day 1 for a wider edge is often premature.\n- Draw the edge with a pen, write the hour, raise the limb above the heart.\n- Not better at 48 to 72 hours: look for pus with ultrasound, ask again about water and bites, and doubt the diagnosis.\n- Peeling and a dark stain in the healing week are normal, and the stain lasts longer on dark skin.'),
    fact('Who stays in hospital, who gets cultures', ['bi-idsa14', 'bi-cultures', 'bi-vandy26'], 'Admit: two or more SIRS signs, confusion or low blood pressure, weak immunity, a failed oral course, vomiting, or any thought of a deep infection. Under 2 months of age: cultures and a full infant work-up.\nBlood cultures are positive in 8% of cellulitis and 5% of erysipelas, so they are not routine. Take them in chemotherapy, neutropenia, severe immune defects, water injuries and animal bites, and in anyone who looks septic.\nPain beyond the picture, numb or dusky skin, blisters or crepitus: surgeon now, see [[necrotizing-toxic]].'),
    fact('Abscess: cut, then add a drug', ['bi-daum17', 'bi-talan16', 'bi-loop', 'bi-vandy26'], 'Drainage is the treatment. Under 1 cm it is usually all a child needs.\nAn antibiotic after drainage helps:\n- 786 people, abscess up to 5 cm: cure with clindamycin 83.1%, TMP-SMX 81.7%, placebo 68.9%. In the 281 children 89.1, 82.4 and 68.5%. Adverse events 21.9, 11.1 and 12.5%.\n- 1,247 people, TMP-SMX 320/1600 mg twice a day for 7 days: 80.5 against 73.6% (difference 6.9 points, 95% CI 2.1 to 11.7).\nDose: TMP-SMX 160/800 mg twice a day in adults; 5 mg/kg of trimethoprim twice a day in children, 320 mg at most. Or clindamycin.\nLoop drainage through two small cuts failed in 8.3% against 14.2% with one long cut, and needs no packing.'),
    fact('Ultrasound: find the pocket', ['bi-usmeta', 'bi-uslook', 'bi-aliem'], 'Linear probe above 8 MHz, two planes, compare with the other side.\n- Cobblestones: bright fat lobules in a net of dark fluid. Cellulitis, but heart failure and lymphedema draw the same net.\n- Abscess: a round dark pocket, brighter behind, contents swirl when you press, no flow on color.\n- Wood and glass: a bright line with a dark shadow. Metal: a comet tail.\n- Gas: bright dots with a dirty gray shadow. It is a late sign, and its absence rules nothing out.\nAccuracy for abscess: sensitivity 94.6%, specificity 85.4% (children 89.9 and 79.9%). It changed care for the better in 10.3% and for the worse in 0.7%.'),
    fact('Again and again: prevention', ['bi-patch13', 'bi-compress', 'bi-idsa14', 'bi-afpssti26'], 'Up to 29% come back. Treat toe webs, eczema, swelling and weight.\n- Penicillin 250 mg twice a day for a year: 22 against 37% with a new episode (treat 6 to spare one). The effect stops with the drug.\n- Compression in chronic swelling: 15 against 40% (hazard ratio 0.23, 95% CI 0.09 to 0.59; 84 patients).\nIDSA suggests penicillin after 3 to 4 episodes a year; compression is advised after 2 leg episodes in 2 years.'),
    fact('Bites: clean, close or not, cover or not', ['bi-bites23', 'bi-bites14', 'bi-closure18', 'bi-human', 'bi-idsa14'], 'Wash with plenty of water under pressure, look for a tooth and test every joint and tendon.\n- Closing dog bites did not raise infection (7.0 against 7.6%, relative risk 0.93, 95% CI 0.6 to 1.4). Close the face. Leave open: hands, punctures, cat and human bites, crushed or late wounds.\n- Preventive antibiotic for 3 to 5 days: hand, face, puncture, cat tooth, joint or bone, crushed tissue, 8 hours or more old, no spleen, liver disease, weak immunity. In hand bites it cut infection from 28 to 2%.\n- Amoxicillin-clavulanate 875/125 mg twice a day; child 25 mg/kg of amoxicillin twice a day, 875 mg at most.\n- Allergy: clindamycin plus ciprofloxacin in adults, plus TMP-SMX in children.'),
    fact('Which mouth, which germ, which shot', ['bi-bites14', 'bi-bites23', 'bi-human', 'bi-catscr'], '- Pasteurella (cat, dog): hot and painful within 24 hours.\n- Capnocytophaga (dog): sepsis days later without a spleen or with heavy alcohol use.\n- Eikenella and strep (human): the fist that met a tooth. Hepatitis B and HIV by status.\n- Bartonella (kitten): papule, then a big node 1 to 2 weeks later. Often no drug; azithromycin 10 mg/kg on day 1, then 5 mg/kg for 4 days (500, then 250 mg over 45.5 kg).\n- Tetanus: vaccine if the last dose was 5 years ago or more (10 for a clean small wound); add immune globulin with under 3 doses in life.\n- Rabies: a healthy dog, cat or ferret is watched 10 days; for a bat, raccoon, skunk or fox start today.'),
    fact('Water and warm tubs', ['bi-vibrio', 'bi-vandy26', 'bi-ecthymag', 'bi-idsa14'], '- Salt or brackish water, raw oysters (Florida, warm months): Vibrio vulnificus, worst with liver disease. Violet blisters and shock within a day; 1 in 5 die. Doxycycline 100 mg twice a day plus ceftazidime or ceftriaxone for 7 to 14 days, early surgery.\n- Lakes and rivers: Aeromonas. Add a fluoroquinolone to the staph and strep drug.\n- Black-centered sore with a halo in neutropenia: ecthyma gangrenosum. Pseudomonas in 74% of 167 cases; treat as sepsis.'),
    fact('Eyelid, fingertip', ['bi-cpsorbit', 'bi-paron17'], 'Eyelid:\n- Preseptal: the eye moves freely, without pain, and sees well. By mouth 5 to 7 days; cephalexin after a skin break, amoxicillin when it comes from the sinuses (many use amoxicillin-clavulanate).\n- Orbital: pain on movement, limited movement, bulging, double or poor vision. CT, eye and ENT doctors, IV ceftriaxone, plus vancomycin and metronidazole if severe. 10 to 14 days, 2 to 3 weeks with an abscess. Most subperiosteal collections heal without a drain.\nFinger:\n- Acute paronychia: lift the fold, let the pus out, soak. A pill is seldom needed.\n- Chronic (6 weeks or more): irritant dermatitis; keep dry, topical steroid, not an antifungal.\n- Felon: hand surgeon opens it.', { varies: true }),
  ],
  traps: [
    'Vancomycin for two swollen brown shins. Raise the leg for a minute: stasis pales, cellulitis does not.',
    'Waiting for "redness" on dark skin. Feel for heat and look for shine.',
    'A pill for an abscess that nobody opened.',
    'Changing the antibiotic on day 1 because the pen line was crossed by a centimeter.',
    'Cephalexin or clindamycin alone for a cat bite.',
    'Stitching the small cut over a knuckle after a fight.',
  ],
};
const Q2: Question[] = [
  Q(CE, 1, 2, ['bi-idsa14', 'bi-moran17'], 'A 44-year-old man with light skin has a warm, tender, spreading pink patch 12 cm wide on one shin since yesterday. No pus, no fever, heart rate 78/min. He has no drug allergy. What do you prescribe?', ['TMP-SMX 160/800 mg twice a day', 'Cephalexin plus TMP-SMX for 7 days', 'Cephalexin 500 mg 4 times a day', 'Vancomycin IV and admission', 'Doxycycline 100 mg twice a day'], 'Cellulitis without pus is mostly strep, and a beta-lactam covers it. Adding TMP-SMX did not raise cure (83.5 against 85.5%). TMP-SMX or doxycycline alone may miss strep, and he has no SIRS sign that would call for vancomycin.'),
  Q(CE, 2, 4, ['bi-weng17', 'bi-alt70'], 'A 71-year-old woman with very dark skin is sent in for "bilateral cellulitis". Both lower legs are swollen, scaly, dark brown and itchy for 6 weeks. She has no fever, heart rate 76/min, white cells 7,200/µL. What is the best next step?', ['Vancomycin IV and two sets of blood cultures', 'Cephalexin for 5 days, then review', 'Venous ultrasound of both legs tonight', 'Skin biopsy of the darkest area', 'Compression, emollient, topical steroid'], 'Both legs, weeks, itch and scale mean stasis dermatitis. Her ALT-70 is 2 (age only), which carries over 80% odds of something other than cellulitis. Antibiotics add harm and no benefit, and clots on both sides at once are unlikely. Biopsy of a swollen shin heals badly and is not needed.'),
  Q(CE, 3, 1, ['bi-daum17', 'bi-vandy26'], 'A 6-year-old boy, 20 kg, has a 3 cm fluctuant abscess on the buttock. It is drained. He is afebrile. What do you add?', ['Nothing, drainage always suffices', 'Clindamycin 200 mg every 8 hours', 'Cephalexin 320 mg every 8 hours', 'Amoxicillin 500 mg twice a day', 'Mupirocin into the cavity'], 'In children with drained abscesses clindamycin cured 89% and TMP-SMX 82% against 69% with placebo. The dose is 10 mg/kg. Drainage alone is reasonable under 1 cm. Cephalexin and amoxicillin miss MRSA, which grew in half of the trial patients.'),
  Q(CE, 4, 0, ['bi-response', 'bi-idsa14'], 'Eighteen hours after her first cephalexin dose, a woman with leg cellulitis calls. The erythema is 1 cm beyond the pen line. Pain is less and she has no fever. What do you do?', ['Continue and see her tomorrow', 'Switch to TMP-SMX now for MRSA', 'Admit her for IV vancomycin', 'Add clindamycin for toxin', 'Order an MRI of the leg'], 'Spread stops within one day in only 55% and 90% respond by day 3, so a small advance on day 1 with less pain is expected. Early switches are often premature. Admission or imaging would follow growing pain, fever, or numb or dusky skin.'),
  Q(CE, 5, 3, ['bi-bites23', 'bi-bites14'], 'A 30-year-old man has two tiny punctures over the index knuckle from his cat 3 hours ago. He is well. Tetanus is up to date. What is right?', ['Close with glue, no antibiotic', 'Cephalexin for 5 days', 'Reassure and ask him to come back if it swells or hurts', 'Leave open, amoxicillin-clavulanate for 3 to 5 days', 'Clindamycin for 7 days'], 'A cat tooth is a needle, and this is a hand: both are reasons for prevention, which cut hand-bite infections from 28 to 2%. Punctures stay open. Cephalexin and clindamycin alone miss Pasteurella, which declares itself within 24 hours.'),
  Q(CE, 6, 2, ['bi-cpsorbit'], 'A 7-year-old girl with brown skin has had a cold for 10 days. Since last night her left lids are swollen shut and dusky. When you open them she cries on looking up, and the eye sits forward. What next?', ['Oral amoxicillin and a call tomorrow', 'Oral cephalexin, warm compresses and review in 2 days', 'IV ceftriaxone and CT of orbit and sinuses', 'Topical antibiotic and an eye patch', 'Oral antihistamine for an insect bite'], 'Pain on eye movement and proptosis place the infection behind the septum. She needs IV treatment, CT, and eye and ENT review. Oral drugs suit preseptal cellulitis, in which the eye moves freely, sees well and does not bulge.'),
  Q(CE, 7, 1, ['bi-vibrio'], 'A 58-year-old man with cirrhosis scraped his calf on an oyster bed in Tampa Bay yesterday. Now he has severe pain, violet blisters and a blood pressure of 84/50 mmHg. Besides calling the surgeon, what do you start?', ['Cefazolin 2 g IV', 'Doxycycline plus ceftriaxone', 'Vancomycin alone', 'Oral amoxicillin-clavulanate', 'Clindamycin plus rifampin by mouth'], 'Liver disease, warm brackish water, hemorrhagic blisters and shock are Vibrio vulnificus: doxycycline plus a third-generation cephalosporin and early surgery. One in five die. Cefazolin, vancomycin and clindamycin do not treat it.'),
];
const F2 = FC(CE, [
  ['Erysipelas against cellulitis', 'Erysipelas: upper dermis and lymph vessels, raised sharp edge, high fever. Cellulitis: deeper dermis and fat, vague edge.'],
  ['Which germ when there is no pus? With pus?', 'No pus: group A and other strep. Pus: S. aureus, MRSA in about half.'],
  ['Cellulitis on dark skin: four things to check', 'Warmth, tenderness, taut shiny skin, prominent pores. Color may be violet, brown, gray or unchanged.'],
  ['Length of treatment for cellulitis', '5 days, longer only if not clearly better.'],
  ['Cephalexin for cellulitis: adult and child', 'Adult 500 mg 4 times a day. Child 16 mg/kg every 8 hours, 500 mg at most.'],
  ['Antibiotic after abscess drainage: gain in the 2017 trial', 'Cure 82 to 83% against 69% with placebo.'],
  ['ALT-70 items', 'Asymmetry 3, age 70 or more 2, white cells 10,000 or more 1, heart rate 90 or more 1. 0 to 2 speaks against cellulitis, 5 to 7 for it.'],
  ['Cobblestones on ultrasound', 'Fluid between fat lobules: cellulitis, but also any edema.'],
  ['First choice for bites', 'Amoxicillin-clavulanate 875/125 mg twice a day; child 25 mg/kg twice a day.'],
  ['Orbital cellulitis: four signs', 'Pain on eye movement, limited movement, bulging, poor or double vision.'],
]);
const C2: CaseFile[] = [
  { id: 'case-cellulitis-1', topic: CE, title: 'The leg that is not red', setting: 'Emergency department, man of 52 years, 95 kg, very dark skin', src: ['bi-soc', 'bi-idsa14', 'bi-alt70', 'bi-response', 'bi-patch13', 'bi-uslook'], takeaway: 'Hand and side light find cellulitis on dark skin. Strep drug, pen line, five days, then fix the toe webs and swelling.',
    steps: [
      { prompt: 'Chills last night and a heavy, sore left leg. The triage note says "no erythema". The shin is slightly darker and shiny.', data: [{ label: 'Temperature', value: '38.3 °C', flag: 'high' }, { label: 'Heart rate', value: '88/min' }, { label: 'White cells', value: '11,400/µL', flag: 'high' }], choices: [
        { text: 'Compare both shins with the back of your hand', correct: true, feedback: 'The left is hot, tender and taut with large pores. That is the erythema you cannot see.' },
        { text: 'Rule out infection, because there is no erythema', feedback: 'On very dark skin it reads as violet-brown, gray or nothing.' },
        { text: 'Wait for blisters', feedback: 'They are late and alarming signs.' },
        { text: 'Order an MRI', feedback: 'A hand costs less and answers faster.' }] },
      { prompt: 'His other leg is normal. What is his ALT-70 (asymmetry 3, age 70 or more 2, white cells 10,000 or more 1, heart rate 90 or more 1)?', choices: [
        { text: '3', feedback: 'Add the white cells.' },
        { text: '4', correct: true, feedback: 'Asymmetry 3 plus white cells 1. 3 to 4 is the gray zone: use judgment, or ask dermatology.' },
        { text: '6', feedback: 'He is under 70 and his heart rate is under 90.' },
        { text: '7', feedback: 'That is the maximum.' }] },
      { prompt: 'No pus; ultrasound shows cobblestones and no pocket. Toe webs are white and cracked. One SIRS sign.', choices: [
        { text: 'Vancomycin plus piperacillin-tazobactam', feedback: 'He is not septic and there is no sign of a deep infection.' },
        { text: 'TMP-SMX by mouth', feedback: 'Not reliable for strep.' },
        { text: 'Cefazolin 1 g IV, then cephalexin', correct: true, feedback: 'One systemic sign makes it moderate. Start IV, switch as he settles.' },
        { text: 'Terbinafine cream alone', feedback: 'Treat the toe webs too, but the leg needs an antibiotic today.' }] },
      { prompt: 'How do you follow the edge on his skin?', choices: [
        { text: 'By color photographs of the shin taken at the same hour every day', feedback: 'Color is the weakest sign here.' },
        { text: 'Pen line at the edge of heat and firmness, with the hour', correct: true, feedback: 'What you feel can be marked and read by the next person.' },
        { text: 'Calf girth only', feedback: 'Swelling lags behind.' },
        { text: 'Daily C-reactive protein', feedback: 'It adds little at the bedside.' }] },
      { prompt: 'Day 5: cool, less tender, still darker and flaking. He asks if he needs more pills.', choices: [
        { text: 'Yes, until the color is normal', feedback: 'The stain can last for months. It is pigment, not infection.' },
        { text: 'Yes, 14 days for everyone', feedback: 'Five days did as well as longer courses when the patient is better.' },
        { text: 'Switch to doxycycline for the stain', feedback: 'It does not clear pigment.' },
        { text: 'No, five days are enough', correct: true, feedback: 'Now treat the toe webs and the swelling, his doors to the next one.' }] },
      { prompt: 'It is his fourth episode this year. What lowers his risk?', choices: [
        { text: 'Compression and penicillin 250 mg twice a day', correct: true, feedback: 'Penicillin: 22 against 37% recurred. Compression in swelling: 15 against 40%.' },
        { text: 'Monthly blood cultures', feedback: 'They prevent nothing.' },
        { text: 'Mupirocin in the nose for 5 days every month', feedback: 'That is for staph boils, not strep cellulitis.' },
        { text: 'Cephalexin at home for the first itch', feedback: 'It treats itch, not recurrence. Give him a plan for fever and heat.' }] },
    ] },
  { id: 'case-cellulitis-2', topic: CE, title: 'The neighbor\'s dog', setting: 'Urgent care, girl of 5 years, 18 kg, light brown skin', src: ['bi-bites23', 'bi-closure18', 'bi-vandy26', 'bi-bites14'], takeaway: 'Wash, search, close the face, leave the hand open, amoxicillin-clavulanate, then rabies and tetanus.',
    steps: [
      { prompt: 'Two hours ago a neighbor\'s dog bit her: a 2 cm tear on the cheek and two punctures on the back of the hand. What comes first?', choices: [
        { text: 'Glue the cheek at once, before it swells and gapes', feedback: 'Never close what you have not washed and searched.' },
        { text: 'Pain relief, then wash under pressure and search', correct: true, feedback: 'Look for a tooth, test finger movement and sensation, feel the skull and jaw.' },
        { text: 'Swab both wounds', feedback: 'A swab of a fresh bite does not predict the germ.' },
        { text: 'Rabies vaccine at once', feedback: 'Ask about the dog first.' }] },
      { prompt: 'Both are clean, no tendon or bone. Which do you close?', choices: [
        { text: 'Both', feedback: 'Punctures on a hand trap germs.' },
        { text: 'Neither of the two', feedback: 'The cheek has good blood supply and the scar matters.' },
        { text: 'The hand only', feedback: 'The wrong way round.' },
        { text: 'The cheek only', correct: true, feedback: 'Closing dog bites did not raise infection (7.0 against 7.6%). The hand stays open.' }] },
      { prompt: 'Antibiotic?', choices: [
        { text: 'Amoxicillin-clavulanate, 450 mg of amoxicillin twice a day', correct: true, feedback: '25 mg/kg for 18 kg, for 3 to 5 days. Face, hand and puncture are three reasons.' },
        { text: 'Cephalexin 290 mg every 8 hours by mouth for 5 to 7 days', feedback: 'Misses Pasteurella and anaerobes.' },
        { text: 'None, she has no fever', feedback: 'Prevention is for the site and depth, not for fever.' },
        { text: 'Azithromycin 180 mg once', feedback: 'Weak against Pasteurella and anaerobes.' }] },
      { prompt: 'The dog is well, vaccinated and at home. Rabies plan?', choices: [
        { text: 'Vaccine and immune globulin now', feedback: 'Not for a healthy animal that can be watched.' },
        { text: 'Kill and test the dog', feedback: 'Watching a healthy dog answers the question.' },
        { text: 'Watch the dog for 10 days', correct: true, feedback: 'If it stays well it was not shedding virus on the day of the bite. Report the bite as your county requires.' },
        { text: 'Nothing, rabies is gone in the US', feedback: 'Wild animals carry it and dogs meet them.' }] },
      { prompt: 'She has had 4 tetanus doses, the last a year ago.', choices: [
        { text: 'Booster today', feedback: 'A dirty wound needs one only if the last dose was 5 years ago or more.' },
        { text: 'Nothing today', correct: true, feedback: 'At least 3 doses in life and the last within 5 years.' },
        { text: 'Immune globulin', feedback: 'Only with under 3 doses or an unknown history.' },
        { text: 'Both', feedback: 'That is for a dirty wound in someone with under 3 doses.' }] },
    ] },
];

/* ─────────────────────────── 3. ticks, syphilis, leprosy, slow sores ─────────────────────────── */
const TI = 'tick-spirochete-myco';
const T3: Topic = {
  id: TI, name: 'Ticks, syphilis, leprosy and slow infections', short: 'Ticks & slow', pillar: 'infection', hue: 265, icon: 'Bug',
  oneLiner: 'Infections in which the calendar makes the diagnosis: days for spotted fever, weeks for Lyme and syphilis, months for the slow sores.',
  bigIdeas: [
    'Erythema migrans in the US is usually a plain, growing oval. The bull\'s eye is the exception.',
    'A typical growing patch after a tick area is treated the same day. Blood tests are still negative in most.',
    'Spotted fever kills in the second week. Doxycycline by day 5 of illness, at any age, before the rash and before any result.',
    'Doxycycline in short courses does not stain children\'s teeth.',
    'A rash on palms and soles, patchy hair loss or a painless ulcer: send RPR and a treponemal test, and an HIV test.',
    'A painless sore that lasts for weeks: ask about travel, fish tanks, thorns and armadillos, and touch it with cotton.',
  ],
  tools: ['rmsf-clock', 'em-expander', 'treponeme-stages', 'ulcer-travel'],
  facts: [
    fact('Words you need', ['bi-cdclyme', 'bi-tickmmwr', 'bi-syph12', 'bi-syphlab', 'bi-cdclep'], '- Erythema migrans: the growing patch of early Lyme disease at the tick bite.\n- Spotted fever: Rickettsia in the lining of small vessels; the rash is leaking vessels.\n- Eschar: a black scab at a bite. Common in other spotted fevers, rare in Rocky Mountain spotted fever (RMSF).\n- Chancre: the firm, painless ulcer of primary syphilis.\n- Condyloma lata: flat, moist, pale plaques of secondary syphilis in warm folds.\n- Gumma: a destructive lump of late syphilis.\n- RPR and VDRL: nontreponemal tests, given as a titer, fall with treatment. Treponemal tests (EIA, TPPA): stay positive for life.\n- Paucibacillary, multibacillary: leprosy with 1 to 5, or more than 5, lesions.'),
    fact('Erythema migrans', ['bi-cdclyme', 'bi-emreview', 'bi-emphoto', 'bi-lyme20'], 'In 70 to 80% of infected people, 3 to 30 days after the bite (mean 7). It grows over days to 5 cm and more, up to 30 cm. Warm, seldom itchy or sore, often in a fold or at the belt.\n- US: one lesion in 81%; central clearing in only 19% (Europe 79%).\n- In 35 patients from Maryland and Delaware the median size was 9 cm at 5.5 days; two (6%) had a bull\'s eye.\n- Several ovals at once: the germ is in the blood, not several bites.\n- An itchy bump under 5 cm within a day or two of the bite is a reaction to saliva.'),
    fact('Lyme disease on dark skin', ['bi-lymerace', 'bi-soc'], 'The patch may look like a bruise: violet, brown or just darker, and smooth. Feel for warmth, use side light, and ask how fast it grew.\nIn one large health system Black patients came less often with erythema migrans and more often with disseminated disease (p = 0.009). They reached care after a mean of 16.3 against 4.0 days (p = 0.062). Pictures in textbooks show light skin; look at the whole back and scalp.'),
    fact('Lyme: test or treat', ['bi-lyme20', 'bi-lymesero'], 'Typical patch and a place with Lyme: treat, do not test. In acute erythema migrans standard two-tier serology is positive in about 25%, and in 55% weeks later.\nAtypical patch: serum now, again in 2 to 3 weeks if negative.\nFirst choice: doxycycline for 10 days at any age, 100 mg twice a day; child 2.2 mg/kg twice a day, 100 mg at most.\n- Amoxicillin 14 days: 500 mg 3 times a day; child 50 mg/kg/day in 3 doses.\n- Cefuroxime 14 days: 500 mg twice a day; child 30 mg/kg/day in 2 doses.\n- Facial palsy 14 to 21 days of doxycycline; carditis 14 to 21 days, admit if PR is over 300 ms; arthritis 28 days.\n- Fatigue or aches after treatment without objective findings: no more antibiotics.', { updated: 'IDSA 2020' }),
    fact('One dose after a tick bite', ['bi-lyme20'], 'All three must be true:\n- Ixodes (blacklegged) tick,\n- from a highly endemic area,\n- attached for 36 hours or more.\nThen one dose of doxycycline within 72 hours of removal: 200 mg, child 4.4 mg/kg. Otherwise watch the site for 30 days. Do not test the tick or the person. Pull the tick straight up with fine tweezers at the skin.\nThere is no preventive drug for spotted fever.'),
    fact('The southern ticks', ['bi-stari', 'bi-alphagal', 'bi-tickmmwr', 'bi-tular'], 'Florida and the South bite with the lone star tick:\n- STARI: an 8 to 30 cm ring within 7 days, cause unknown, need for antibiotics unknown.\n- Ehrlichiosis: fever, headache, low white cells and platelets; rash in about a third, more often in children. Doxycycline.\n- Alpha-gal: hives or anaphylaxis 2 to 6 hours after mammal meat, weeks to months after the bite. See [[urticaria]].\n- Tularemia (ticks, rabbits): a sore with a big tender node. Adult: ciprofloxacin 750 mg twice a day for 10 days; gentamicin if ill.\nAnaplasmosis comes with the Lyme tick; under 10% have a rash.'),
    fact('RMSF: the rash comes late', ['bi-tickmmwr', 'bi-arizona'], 'Fever, headache, belly pain, sore calves. Only 55 to 60% recall a tick.\n- Day 2 to 4 of fever: pink macules of 1 to 5 mm that blanch, on wrists, ankles and forearms. On dark skin they are faint; look at wrists, palms and soles.\n- Then inward to the trunk and onto palms and soles.\n- Day 5 to 6: petechiae. This is already advanced disease.\nUnder half have a rash in the first 3 days, some never do. Clues: platelets under 130,000/µL (93% of fatal cases, 21% of survivors), sodium under 137 mmol/L, a normal white count. For the wider list see [[fever-purpura]].'),
    fact('RMSF: the day decides', ['bi-arizona', 'bi-cdcrmsf', 'bi-tickmmwr'], 'Arizona, 205 patients, 60% under 18: doxycycline on days 1 to 5 of illness, no deaths in 41 patients; on day 6, 3 of 9 died; on day 7, 3 of 11; on day 8, 2 of 5.\n- Adult, and child from 45 kg: 100 mg twice a day. Under 45 kg: 2.2 mg/kg twice a day.\n- Until 3 days after the fever ends, at least 5 to 7 days in all.\n- Any age and also in pregnancy with a specialist. Chloramphenicol is the only other drug, with more deaths.\n- Send serum now and 2 to 4 weeks later; the first is usually negative. Never wait for it.'),
    fact('Syphilis: the stages on the skin', ['bi-syph20', 'bi-syph12', 'bi-syphskin'], '- Primary: about 3 weeks after contact (10 to 90 days), one firm, clean, painless ulcer with firm nodes. 2 to 7% sit outside the genitals: lip, finger, nipple. Heals in 3 to 6 weeks.\n- Secondary: 6 to 12 weeks after the chancre, for 1 to 3 months. Even, symmetric spots on trunk, palms and soles, little itch; gray mucous patches; condyloma lata; moth-eaten hair loss (4 to 12.5%); nodes nearly always.\n- Dark skin: spots are copper, brown or violet with a fine collar of scale; ring shapes sit beside nose and mouth.\n- Latent: no signs, positive blood. Early within 1 year.\n- Tertiary: up to a third if untreated, 3 to 10 years on for the gumma.\n- Nerves, eyes and ears can be hit at any stage.\nNewborn: [[newborn-blisters]].'),
    fact('Syphilis: reading the blood', ['bi-syphlab', 'bi-syphcdc'], 'Antibodies may lag the chancre by up to 2 weeks.\n- Primary: RPR reactive in only 49 to 76%, TPPA in 94.5%. Negative with a typical ulcer: treat and repeat.\n- Secondary: RPR 91 to 100%, TPPA 100%. A negative RPR with a florid rash: ask the lab to dilute (prozone, 1.8%).\n- Late: RPR falls or fades, treponemal stays.\n- After treatment compare the same test at 6 and 12 months: a fourfold fall (two dilutions, 1:64 to 1:16) is success. A fourfold rise is reinfection or failure.'),
    fact('Syphilis: treatment and the penicillin shortage', ['bi-syphcdc', 'bi-bicillin', 'bi-syph20'], 'Primary, secondary and early latent: benzathine penicillin G 2.4 million units IM once; child 50,000 units/kg, adult dose at most. Late latent: the same once a week for 3 weeks.\n- Allergy, not pregnant: doxycycline 100 mg twice a day for 14 days. Pregnant: desensitize and give penicillin.\n- Fever and aches within 24 hours are the Jarisch-Herxheimer reaction, not allergy.\n- HIV test, partners, health department.\n- Supply: Bicillin L-A stays short, recovery now expected at the end of 2027. CDC asks clinics to keep it for pregnant patients and lets imported Lentocilin be used. In a child any acquired syphilis means a child protection evaluation.', { updated: 'April 2026' }),
    fact('Leprosy is in Florida', ['bi-cdclep', 'bi-uflep', 'bi-hrsa25'], '205 US cases in 2024, Florida among the leading states, some without travel; armadillos carry it.\n- Few-lesion form: one or a few sharp patches, pale on dark skin and copper on light, that have lost feeling, hair and sweat.\n- Many-lesion form: many vague patches and nodules, thick earlobes, lost eyebrows, little numbness at first.\n- Feel the ulnar nerve and the great auricular nerve.\n- Reactions: patches swell and nerves fail (type 1), or crops of tender nodules with fever (type 2). Prednisone the same day saves the nerve.\nUS treatment since 2025: rifampin 600 mg, moxifloxacin 400 mg and minocycline 100 mg once a month, 12 months for 1 to 5 lesions, 24 for more. WHO still uses daily multidrug packs.', { updated: 'HRSA 2025', varies: true }),
    fact('Slow sores: ask where you have been', ['bi-leish', 'bi-miltef', 'bi-marinum', 'bi-buruli', 'bi-whoburuli', 'bi-skintb', 'bi-anthrax'], '- Leishmaniasis: sand fly, weeks later a painless ulcer with a raised rim. Biopsy the rim for PCR and species; Latin American Viannia can reach the nose. Miltefosine 50 mg 2 or 3 times a day by weight, 28 days, from 12 years, never in pregnancy.\n- M. marinum: fish tank, hand in 9 of 10; a line of nodules in under 25%. Culture at 30 to 32 °C. Clarithromycin plus ethambutol, 3 to 4 months.\n- Buruli: West Africa, Australia; painless lump, then a wide undermined ulcer. Rifampin plus clarithromycin 8 weeks, 96% healed at a year.\n- Skin TB: apple-jelly plaque, or a draining neck node.\n- Thorn or rose, then nodules in a line: sporotrichosis, see [[tinea]].\n- Hides, then a painless black sore in 1 to 7 days: anthrax, call public health.'),
  ],
  traps: [
    'Waiting for a bull\'s eye, or for a positive Lyme test, before treating a 10 cm growing patch.',
    'Ceftriaxone for fever and rash in July without doxycycline.',
    'Holding doxycycline from a 4-year-old because of her teeth.',
    'Leaving out RMSF because nobody saw a tick, or because the rash is absent on day 3.',
    'Calling the palms and soles rash "hand, foot and mouth" in an adult and sending no RPR.',
    'Penicillin allergy label after a Jarisch-Herxheimer fever.',
  ],
};
const Q3: Question[] = [
  Q(TI, 1, 3, ['bi-lyme20', 'bi-lymesero', 'bi-emreview'], 'In June a 9-year-old boy, 30 kg, with dark brown skin comes back from a farm in Pennsylvania. Behind his knee is a warm, smooth, violet-brown oval, 6 cm on Monday and 11 cm today. There is no ring. What do you do?', ['Send Lyme serology today and treat if positive', 'Topical steroid and review in a week', 'Cephalexin for 5 days', 'Doxycycline 66 mg twice a day for 10 days', 'One dose of doxycycline 132 mg'], 'A warm oval that grows by centimeters over days after exposure in Pennsylvania is erythema migrans; only about 19% in the US clear in the center. Serology is positive in about a quarter at this stage, so it would mislead. Doxycycline 2.2 mg/kg twice a day is right at any age. The single dose is for prevention after a bite, not for disease.'),
  Q(TI, 2, 0, ['bi-cdcrmsf', 'bi-arizona', 'bi-tickmmwr'], 'A 4-year-old girl, 16 kg, in North Carolina has had fever, headache and belly pain for 4 days in July. Faint pink macules appeared on wrists and ankles this morning. Platelets are 118,000/µL. No one saw a tick. What is best?', ['Doxycycline 35 mg twice a day now', 'Doxycycline once serology is positive', 'Amoxicillin for scarlet fever', 'Chloramphenicol, to spare her teeth', 'Observe, most viral rashes start so'], 'Summer fever, a rash that starts at wrists and ankles, and low platelets mean RMSF until shown otherwise. In Arizona nobody died when doxycycline started by day 5. Early serology is negative, 40% or more recall no tick, short courses do not stain teeth, and chloramphenicol carries more deaths.'),
  Q(TI, 3, 2, ['bi-lyme20'], 'A hiker in Connecticut pulled a flat blacklegged tick from her thigh this morning. It was not there at last night\'s shower, 12 hours ago. She asks for "the one pill". What is the right answer?', ['Doxycycline 200 mg once', 'Doxycycline twice a day for 10 days', 'No drug, watch the site for 30 days', 'Amoxicillin for 14 days', 'Send the tick for testing'], 'The single dose needs an Ixodes tick, a highly endemic area and at least 36 hours of attachment. Hers was attached for 12 hours at most. Testing the tick does not predict illness in the person, and treatment courses are for disease.'),
  Q(TI, 4, 4, ['bi-syphlab', 'bi-syphskin', 'bi-syph12'], 'A 26-year-old man with dark brown skin has copper papules with fine scale on trunk, palms and soles, patchy hair loss and enlarged nodes. RPR is reported nonreactive. The treponemal test is positive. What explains the RPR?', ['He was treated and cured years ago', 'The rash is not syphilis', 'He is in the first 2 weeks', 'HIV has erased the antibody', 'Antibody excess: ask for dilution'], 'In secondary syphilis the RPR is reactive in 91 to 100%. A negative one with a florid picture is the prozone: too much antibody, which dilution unmasks. An old cured infection gives no fresh rash, and the first weeks show a chancre, not palms and hair loss.'),
  Q(TI, 5, 1, ['bi-syphcdc', 'bi-syph20'], 'Eight hours after her first penicillin injection for secondary syphilis, a woman of 31 years has 38.8 °C, chills and aches, and her rash is brighter. No wheals, no wheeze, blood pressure 118/70 mmHg. What do you tell her?', ['Allergy: she must never take penicillin again', 'Expected reaction; rest and acetaminophen', 'Sepsis: come in for ceftriaxone', 'Treatment failure: repeat the dose now', 'Serum sickness: start prednisone'], 'The Jarisch-Herxheimer reaction starts 6 to 12 hours after the first dose and ends within a day. Allergy would bring wheals, wheeze or low pressure within the first hour. Serum sickness needs a week or more. A false allergy label would cost her the best drug.'),
  Q(TI, 6, 3, ['bi-uflep', 'bi-cdclep', 'bi-hrsa25'], 'A 61-year-old roofer from central Florida, no travel, has two sharply edged coppery patches on his trunk for a year. Two antifungals failed. KOH is negative. The patches are dry, hairless, and he does not feel cotton on them. What confirms the diagnosis?', ['Wood lamp', 'RPR titer', 'Third antifungal trial', 'Biopsy of the edge of a patch', 'Patch testing'], 'A patch without feeling is leprosy until shown otherwise, and Florida sees cases without travel. Biopsy at the active edge shows granulomas and bacilli around nerves. Tinea itches, scales at the rim, keeps its feeling and has a positive KOH.'),
  Q(TI, 7, 0, ['bi-marinum'], 'A pet-shop worker has a violet nodule on the index finger for 7 weeks and three more in a line up the forearm. Cephalexin failed. Which request to the lab matters most?', ['Culture the biopsy at 30 to 32 °C', 'Gram stain with 24-hour culture', 'Blood cultures in three sets', 'Viral PCR from the surface', 'Anaerobic transport and culture at 37 °C'], 'Fish tank, finger and a line of nodules over weeks are Mycobacterium marinum, which grows at 30 to 32 °C and is missed at 37 °C. Sporotrichosis is the other cause of such a line and grows from the same cool culture. Routine bacterial or viral studies answer nothing here.'),
];
const F3 = FC(TI, [
  ['Erythema migrans: timing and size', '3 to 30 days after the bite (mean 7), grows to 5 cm or more, up to 30 cm.'],
  ['Share of US erythema migrans with central clearing', 'About 19%. Most are evenly colored.'],
  ['Treatment of erythema migrans', 'Doxycycline 100 mg (child 2.2 mg/kg) twice a day for 10 days at any age, or amoxicillin for 14 days.'],
  ['Single-dose doxycycline after a tick: conditions', 'Ixodes tick, highly endemic area, 36 hours or more attached, within 72 hours of removal. 200 mg, child 4.4 mg/kg.'],
  ['RMSF rash: path', 'Day 2 to 4: wrists and ankles, then inward to the trunk and onto palms and soles. Petechiae by day 5 to 6.'],
  ['RMSF: last safe day to start', 'Day 5 of illness. Doxycycline 100 mg, or 2.2 mg/kg under 45 kg, twice a day.'],
  ['Chancre in one sentence', 'One firm, clean, painless ulcer about 3 weeks after contact, with firm painless nodes.'],
  ['Prozone', 'So much antibody that the RPR reads negative; dilute the serum.'],
  ['Success after syphilis treatment', 'Fourfold fall of the RPR (two dilutions, such as 1:64 to 1:16) within 12 months.'],
  ['Hypopigmented patch without feeling', 'Leprosy. Biopsy the edge, feel the nerves.'],
]);
const C3: CaseFile[] = [
  { id: 'case-tick-spirochete-myco-1', topic: TI, title: 'Day 4 of a summer fever', setting: 'Rural emergency department in Arkansas, boy of 6 years, 21 kg, dark brown skin', src: ['bi-tickmmwr', 'bi-cdcrmsf', 'bi-arizona'], takeaway: 'Summer fever, headache, low platelets and sodium: doxycycline today, 2.2 mg/kg twice a day, before the petechiae and before the lab.',
    steps: [
      { prompt: 'Fever, headache and vomiting for 4 days. A clinic gave amoxicillin on day 2. His mother says there is no rash.', data: [{ label: 'Temperature', value: '39.7 °C', flag: 'high' }, { label: 'Platelets', value: '112,000/µL', flag: 'low' }, { label: 'Sodium', value: '131 mmol/L', flag: 'low' }, { label: 'White cells', value: '6,900/µL' }], choices: [
        { text: 'Undress him; look at wrists, ankles, palms and soles in good light', correct: true, feedback: 'You find faint 2 mm macules at wrists and ankles that vanish on pressure. They are easy to miss on dark skin.' },
        { text: 'Accept the history, call it viral and check him again in 2 days', feedback: 'Low platelets and sodium in July need an explanation today.' },
        { text: 'Stop amoxicillin and call it a drug rash', feedback: 'Drug rashes start on the trunk and do not lower the sodium.' },
        { text: 'Ask for a tick, and exclude RMSF if there was none', feedback: 'Only 55 to 60% recall a tick.' }] },
      { prompt: 'What do you give?', choices: [
        { text: 'Ceftriaxone alone', feedback: 'It covers meningococcus, and you may add it, but it does nothing to Rickettsia.' },
        { text: 'Azithromycin', feedback: 'It does not treat RMSF.' },
        { text: 'Doxycycline 46 mg twice a day', correct: true, feedback: '2.2 mg/kg for 21 kg. Give the first dose now, by mouth if he keeps it down, otherwise IV.' },
        { text: 'Chloramphenicol, because he is under 8', feedback: 'Doxycycline is first choice at every age. Chloramphenicol carries more deaths.' }] },
      { prompt: 'The father worries about brown teeth.', choices: [
        { text: 'He is right; stop after one dose', feedback: 'This child could die of the disease.' },
        { text: 'Short courses do not stain teeth', correct: true, feedback: 'Children treated for RMSF had the same teeth as others. Staining belongs to older tetracyclines.' },
        { text: 'It happens, but the teeth can be bleached', feedback: 'It has not been shown with short doxycycline courses.' },
        { text: 'Give calcium with each dose', feedback: 'Calcium binds the drug and lowers its level.' }] },
      { prompt: 'The first serology comes back negative on day 6. He is better and has had no fever since yesterday.', choices: [
        { text: 'Stop: it was not RMSF', feedback: 'The first sample is usually negative.' },
        { text: 'Switch to amoxicillin', feedback: 'No reason to.' },
        { text: 'Repeat the same test tomorrow morning', feedback: 'Too early. Antibody takes weeks.' },
        { text: 'Go on; second serum in 2 to 4 weeks', correct: true, feedback: 'Treat until 3 days after the fever ends, at least 5 to 7 days. A fourfold rise confirms it.' }] },
      { prompt: 'His sister of 3 years played in the same yard and is well. What does she need?', choices: [
        { text: 'Tick checks, and care at the first fever', correct: true, feedback: 'No preventive drug works. Dogs need tick control too.' },
        { text: 'One dose of doxycycline', feedback: 'That is for Lyme prevention after an Ixodes bite in an endemic area.' },
        { text: 'Seven days of doxycycline as prevention', feedback: 'It may only delay the illness.' },
        { text: 'Serology now', feedback: 'Past exposure is common and would mislead.' }] },
    ] },
  { id: 'case-tick-spirochete-myco-2', topic: TI, title: 'The rash that came to the palms', setting: 'Student clinic, man of 22 years, light skin with freckles', src: ['bi-syphcdc', 'bi-syphlab', 'bi-syph20', 'bi-syphskin', 'bi-bicillin'], takeaway: 'Palms, soles, mouth and hair: RPR plus treponemal test plus HIV test. Penicillin once, then watch the titer fall fourfold.',
    steps: [
      { prompt: 'For 2 weeks he has had pink to copper spots on trunk, palms and soles that hardly itch. He took them for pityriasis rosea. What single question helps most?', choices: [
        { text: 'Did you change your soap or washing powder lately?', feedback: 'Contact dermatitis itches and does not make even spots on palms and trunk.' },
        { text: 'Did you have a painless sore in the last months?', correct: true, feedback: 'Yes: one on the penis 2 months ago that healed alone.' },
        { text: 'Does anyone at home itch?', feedback: 'A scabies question; he hardly itches.' },
        { text: 'Did you eat shellfish?', feedback: 'These are fixed spots, not wheals.' }] },
      { prompt: 'Which tests today?', choices: [
        { text: 'RPR with titer, treponemal test, HIV test', correct: true, feedback: 'Add gonorrhea and chlamydia at every exposed site.' },
        { text: 'Skin biopsy first, blood only if it is unclear', feedback: 'Blood is faster, cheaper and reactive in nearly all.' },
        { text: 'KOH of a palm', feedback: 'Tinea does not strike both palms and trunk like this.' },
        { text: 'Throat swab for strep', feedback: 'Guttate psoriasis has thicker scale and spares the palms.' }] },
      { prompt: 'RPR 1:128, treponemal test positive, HIV negative. He once had hives after amoxicillin at age 3 and has taken it since without trouble.', data: [{ label: 'RPR', value: '1:128', flag: 'high' }, { label: 'Vision, hearing', value: 'normal' }], choices: [
        { text: 'Doxycycline 100 mg twice a day for 14 days', feedback: 'A fallback for true allergy. He tolerates penicillins.' },
        { text: 'Azithromycin 2 g once', feedback: 'Resistance is common.' },
        { text: 'Lumbar puncture first', feedback: 'Not without nerve, eye or ear signs.' },
        { text: 'Benzathine penicillin G 2.4 million units IM', correct: true, feedback: 'One dose for primary, secondary and early latent syphilis.' }] },
      { prompt: 'Six months later the RPR is 1:32. What does it mean?', choices: [
        { text: 'Failure: repeat treatment', feedback: 'Compare dilutions: 128, 64, 32 is two steps.' },
        { text: 'Too small a fall to count as a response', feedback: 'Two steps is the threshold.' },
        { text: 'Fourfold fall: he responded', correct: true, feedback: 'Check again at 12 months with the same test and lab.' },
        { text: 'Reinfection', feedback: 'That needs a fourfold rise, 1:512.' }] },
      { prompt: 'His treponemal test is still positive. He asks if he is still infected.', choices: [
        { text: 'Yes, treat until it turns negative', feedback: 'It hardly ever does.' },
        { text: 'No, it stays positive for life', correct: true, feedback: 'Only the RPR follows activity. Give him the titer and date in writing for the next doctor.' },
        { text: 'Unclear, repeat it monthly', feedback: 'It carries no more information.' },
        { text: 'It proves that he is immune', feedback: 'He can catch syphilis again.' }] },
    ] },
];

export const DOMAIN: Domain = { sources: SOURCES, topics: [ T1, T2, T3,], questions: [ ...Q1, ...Q2, ...Q3,], flashcards: [ ...F1, ...F2, ...F3,], cases: spreadAll([ ...C1, ...C2, ...C3,]), notConfirmed: NOT_CONFIRMED };
