import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-ct.md. Rules from copyrighted guidance are restated in our own words and cited. */
const SOURCES: Source[] = [
  { id: 'ct-cle23', label: 'Cutaneous lupus erythematosus and its relation to systemic lupus: review 2023 (PMC10152495)', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10152495' },
  { id: 'ct-dle25', label: 'Discoid lupus erythematosus and its progression to systemic lupus erythematosus across age groups: a systematic review', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12577789/' },
  { id: 'ct-dle24', label: 'Review of discoid and other chronic cutaneous lupus: clinic, immunofluorescence and course', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11050979' },
  { id: 'ct-dleblack', label: 'Sangha. Beyond the plaque: clinical considerations in the evaluation of discoid lupus erythematosus in Black patients. J Clin Aesthet Dermatol 2026', year: 2026, url: 'https://jcadonline.com/beyond-the-plaque-clinical-considerations-in-the-evaluation-of-discoid-lupus-erythematosus-in-black-patients/' },
  { id: 'ct-acr25', label: '2025 American College of Rheumatology guideline for the treatment of systemic lupus erythematosus', year: 2025, url: 'https://assets.contentstack.io/v3/assets/bltee37abb6b278ab2c/bltdf97323a3723de0f/lupus-guideline-sle-2025.pdf' },
  { id: 'ct-eular23sle', label: 'EULAR recommendations for the management of systemic lupus erythematosus: 2023 update', year: 2023, url: 'https://pubmed.ncbi.nlm.nih.gov/37827694/', note: 'abstract only' },
  { id: 'ct-aao25', label: 'Retina Today: an update on hydroxychloroquine retinopathy screening (AAO revision of October 2025)', year: 2026, url: 'https://retinatoday.com/articles/2026-oct/an-update-on-hydroxychloroquine-retinopathy-screening', note: 'summary of Marmor and others, Ophthalmology 2026; the statement itself was not read' },
  { id: 'ct-hcqlabel', label: 'DailyMed: hydroxychloroquine sulfate tablets, prescribing information', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=84b00366-96ef-41e1-bac6-5d24acdb9e1d' },
  { id: 'ct-sle19', label: 'Aringer M and others. 2019 EULAR/ACR classification criteria for systemic lupus erythematosus', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6827566/' },
  { id: 'ct-lavender', label: 'HCPLive: anifrolumab meets primary end point in phase 3 LAVENDER trial of cutaneous lupus, December 22, 2026', year: 2026, url: 'https://hcplive.com/view/anifrolumab-meets-primary-end-point-phase-3-lavender-trial-cutaneous-lupus', note: 'company topline, no response rates yet' },
  { id: 'ct-amethyst', label: 'Dermatology Times: litifilimab meets primary end point in phase 3 cutaneous lupus trial, December 3, 2026', year: 2026, url: 'https://www.dermatologytimes.com/view/litifilimab-meets-primary-end-point-phase-3-cutaneous-lupus-trial', note: 'company topline, no response rates yet' },
  { id: 'ct-chb18', label: 'Congenital heart block from neonatal lupus: provider survey with review of risks', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6099126' },
  { id: 'ct-chb23', label: 'Timing of congenital complete heart block in anti-Ro positive pregnancies: systematic review', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10166639' },
  { id: 'ct-patch', label: 'Izmirly P and others. Hydroxychloroquine to prevent recurrent congenital heart block (PATCH). J Am Coll Cardiol 2020', year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/32674792/', note: 'abstract' },
  { id: 'ct-duke', label: 'Duke ReproRheum: antibodies to Ro/SSA and pregnancy', year: 2024, url: 'https://reprorheum.duke.edu/antibodies-to-ro-ssa/' },
  { id: 'ct-nledn', label: 'DermNet: neonatal lupus erythematosus', year: 2024, url: 'https://dermnetnz.org/topics/neonatal-lupus-erythematosus' },
  { id: 'ct-imacs23', label: 'Oldroyd AGS and others. International guideline for idiopathic inflammatory myopathy-associated cancer screening (IMACS). Nat Rev Rheumatol 2023', year: 2023, url: 'https://discovery.ucl.ac.uk/10182984/1/Cancer%20Guidelines.pdf' },
  { id: 'ct-dmab24', label: 'Dermatomyositis: clinical features, autoantibodies and pathogenesis, review 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10924937' },
  { id: 'ct-dmab19', label: 'Myositis-specific autoantibodies and their clinical associations in dermatomyositis, review 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6880256' },
  { id: 'ct-dmguide24', label: 'Dermatomyositis: practical guidance and unmet needs. ImmunoTargets Ther 2024', year: 2024, url: 'https://dovepress.com/dermatomyositis-practical-guidance-and-unmet-needs-peer-reviewed-fulltext-article-ITT' },
  { id: 'ct-dm25', label: 'Dermatomyositis: classification, skin findings and treatment, review 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/12328487/' },
  { id: 'ct-dmdark', label: 'Institut de Myologie summary of Akuffo-Addo E and others. Cutaneous manifestations of dermatomyositis in individuals with dark skin. J Dtsch Dermatol Ges 2025', year: 2025, url: 'https://www.institut-myologie.org/en/?p=49062', note: 'summary, paper not read in full' },
  { id: 'ct-proderm', label: 'Aggarwal R and others. Trial of intravenous immune globulin in dermatomyositis (ProDERM). N Engl J Med 2022', year: 2022, url: 'https://epub.ub.uni-muenchen.de/112917/', note: 'abstract' },
  { id: 'ct-jdm24', label: 'Juvenile idiopathic inflammatory myopathies: autoantibodies, clinic and treatment, review 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11430821/' },
  { id: 'ct-jdmshare', label: 'Bellutti Enders F and others. Consensus-based recommendations for the management of juvenile dermatomyositis (SHARE). Ann Rheum Dis 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5284351' },
  { id: 'ct-capstage22', label: 'Nailfold capillaroscopy: scleroderma-type patterns and giant capillaries, review 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8922564' },
  { id: 'ct-capfast24', label: 'CAPI-score: a quantitative algorithm for nailfold videocapillaroscopy, with the fast-track rules', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11637479' },
  { id: 'ct-ssc13', label: '2013 ACR/EULAR classification criteria for systemic sclerosis, table reproduced in Medicina 2023', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9967997/table/medicina-59-00247-t002' },
  { id: 'ct-vedoss21', label: 'Bellando-Randone S and others. Progression of patients with Raynaud phenomenon to systemic sclerosis (VEDOSS). Lancet Rheumatol 2021', year: 2021, url: 'https://eprints.whiterose.ac.uk/181443/6/RANDONE-DelGaldoLRHEUMR2.pdf' },
  { id: 'ct-eular23ssc', label: 'Del Galdo F and others. EULAR recommendations for the treatment of systemic sclerosis: 2023 update. Ann Rheum Dis 2025', year: 2025, url: 'https://discovery.ucl.ac.uk/id/eprint/10198752/1/Denton_ard-2024-226430.full.pdf' },
  { id: 'ct-src14', label: 'Scleroderma renal crisis: risk factors and outcome. J Rheumatol 2014', year: 2014, url: 'https://www.jrheum.org/content/jrheum/41/6/1040.full.pdf' },
  { id: 'ct-mrss17', label: 'Khanna D and others. Standardization of the modified Rodnan skin score for use in clinical trials of systemic sclerosis. 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5431585' },
  { id: 'ct-sscab23', label: 'Autoantibodies in systemic sclerosis: table of clinical correlates, 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9892343/table/T1' },
  { id: 'ct-mimic09', label: 'Scleroderma mimics: scleredema, scleromyxedema, eosinophilic fasciitis and nephrogenic systemic fibrosis, review', year: 2009, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2706095' },
  { id: 'ct-ef25', label: 'Eosinophilic fasciitis: review of clinic, imaging and treatment, 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11922073' },
  { id: 'ct-share19', label: 'Zulian F and others. Consensus-based recommendations for the management of juvenile localised scleroderma (SHARE). Ann Rheum Dis 2019', year: 2019, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6691928' },
  { id: 'ct-zulian06', label: 'Zulian F and others. Juvenile localized scleroderma: clinical and epidemiological features in 750 children. Rheumatology 2006', year: 2006, url: 'https://cris.tau.ac.il/en/publications/juvenile-localized-scleroderma-clinical-and-epidemiological-featu/', note: 'abstract' },
  { id: 'ct-jlseye07', label: 'Zannin ME and others. Ocular involvement in children with localised scleroderma. Br J Ophthalmol 2007', year: 2007, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2001010' },
  { id: 'ct-ecds21', label: 'Scleroderma en coup de sabre and Parry-Romberg syndrome in 14 children. Pediatr Rheumatol 2021', year: 2021, url: 'https://discovery.ucl.ac.uk/10135501/1/s12969-021-00512-6.pdf' },
  { id: 'ct-en07', label: 'Schwartz RA, Nervi SJ. Erythema nodosum: a sign of systemic disease. Am Fam Physician 2007', year: 2007, url: 'https://www.aafp.org/pubs/afp/issues/2007/0301/p695.html' },
  { id: 'ct-enkids22', label: 'Erythema nodosum in children: a narrative review and a practical approach. Children 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9025345' },
  { id: 'ct-enmsd', label: 'MSD Manual Professional: erythema nodosum', year: 2025, url: 'https://www.msdmanuals.com/professional/dermatologic-disorders/hypersensitivity-and-inflammatory-disorders/erythema-nodosum' },
  { id: 'ct-panped', label: 'Panniculitis in children: histology and clinic, review 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8395775' },
  { id: 'ct-pandermnet', label: 'DermNet: panniculitis', year: 2024, url: 'https://www.dermnetnz.org/topics/panniculitis' },
  { id: 'ct-pcds', label: 'Primary Care Dermatology Society: panniculitis', year: 2024, url: 'https://www.pcds.org.uk/clinical-guidance/panniculitis' },
  { id: 'ct-nv25', label: 'Nodular vasculitis: retrospective study of 62 patients. Dermatology 2025', year: 2025, url: 'https://karger.com/drm/article-split/241/1/27/916216/Nodular-Vasculitis-Retrospective-Study-of-an' },
  { id: 'ct-ga06', label: 'Diagnosis and management of granuloma annulare. Am Fam Physician 2006', year: 2006, url: 'https://www.aafp.org/pubs/afp/issues/2006/1115/p1729.html' },
  { id: 'ct-gaassoc21', label: 'Barbieri JS and others. Association of granuloma annulare with type 2 diabetes, hyperlipidemia, autoimmune disorders and hematologic malignant neoplasms. JAMA Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8190702' },
  { id: 'ct-gatx21', label: 'Granuloma annulare: review of pathogenesis and treatment evidence, 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8423598' },
  { id: 'ct-nl20', label: 'Squamous cell carcinoma in necrobiosis lipoidica: case report and review, 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7687341' },
  { id: 'ct-sarc22', label: 'Koneti and others. Cutaneous sarcoidosis: review. Cureus 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9481194' },
  { id: 'ct-ats20', label: 'Crouser ED and others. Diagnosis and detection of sarcoidosis: American Thoracic Society guideline 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7159433' },
  { id: 'ct-lofgren', label: "Patient.info Professional: Löfgren's syndrome", year: 2024, url: 'https://patient.info/doctor/multisystem-diseases/lofgrens-syndrome' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spread = (c: CaseFile, n: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) });

/* ───────────── 1. lupus of the skin ───────────── */
const CL = 'cutaneous-lupus';
const T1: Topic = {
  id: CL, name: 'Lupus of the skin', short: 'Skin lupus', pillar: 'systemic', hue: 340, icon: 'Sun',
  oneLiner: 'Name the form first: it tells you whether the skin will scar, which antibody to send and how likely the rest of the body is involved.',
  bigIdeas: [
    'Three families: acute (malar, tied to active SLE), subacute (rings, anti-Ro, often a drug) and chronic (discoid, tumid, profundus, chilblain).',
    'Discoid lupus scars. Every month of activity costs hair and pigment, most of all on dark skin.',
    'The clean fold beside the nose and the spared knuckles point to lupus; dermatomyositis takes both.',
    'Everyone with any form gets sun protection, a check for SLE at the start and once a year, and usually hydroxychloroquine at 5 mg/kg of real weight or less.',
    'Anti-Ro in a woman who may become pregnant is news she needs now: heart block in 2 of 100 babies.',
    'The SLE points classify patients for studies. They do not make or exclude the diagnosis.',
  ],
  tools: ['lupus-forms', 'malar-or-not', 'sle-score', 'hcq-dose'],
  facts: [
    fact('Words you need', ['ct-cle23', 'ct-dle24', 'ct-sle19'], '- CLE: cutaneous lupus erythematosus, lupus seen in the skin, with or without disease elsewhere.\n- ACLE, SCLE, DLE: the acute, subacute and discoid forms.\n- Lupus-specific: the biopsy shows interface dermatitis (cells attack the basal layer). Nonspecific: signs of SLE in skin vessels or hair, such as vasculitis, livedo, Raynaud or non-scarring hair loss.\n- Follicular plugging: keratin stoppers in the hair openings, typical of DLE.\n- Conchal bowl: the hollow of the outer ear, a favorite DLE site.\n- Lupus band: granular antibody and complement along the junction on immunofluorescence.\n- Anti-Ro (SSA): the antibody of SCLE, Sjögren disease and neonatal lupus.\n- CLASI: a score with separate points for activity (erythema, scale) and damage (pigment, scar).'),
    fact('How light starts it', ['ct-cle23'], 'Ultraviolet light injures keratinocytes; their remains reach plasmacytoid dendritic cells, which release type I interferon. T cells then attack the basal layer. That is why the rash follows light by days to weeks, and why the new drugs aim at interferon.'),
    fact('Acute: the butterfly', ['ct-cle23', 'ct-sle19'], 'Flat or slightly raised erythema over cheeks and nose bridge, folds spared, lasting days to weeks. A widespread form covers chest and arms.\n- Seen in 30 to 50% of people with SLE; ANA positive in about 95%.\n- Dark skin: dusky violet or simply darker cheeks, a little swollen and warm.\n- No scar.\nLook for kidney disease the same day: urine protein to creatinine, blood pressure, creatinine, C3, C4, anti-dsDNA, blood count.'),
    fact('Subacute: rings and a drug list', ['ct-cle23'], 'Scaly rings or psoriasis-like plaques on upper back, chest V and outer arms. The face is mostly spared.\n- Anti-Ro in about 70%, ANA in 70 to 80%.\n- Up to 50% meet criteria for SLE, mostly by joints; under 10% have organ disease.\n- Up to one third are caused by a drug: proton-pump inhibitors, thiazides, calcium channel blockers, terbinafine, anticonvulsants, TNF inhibitors.\n- No scar, but pale patches can stay for months, plain to see on dark skin.'),
    fact('Discoid: the form that scars', ['ct-dle25', 'ct-dle24', 'ct-dleblack'], 'Coin-shaped plaques on scalp, face, ears and lips. Scale sticks in the follicles; the center turns pale and thin, the rim stays dark.\n- Localized: above the neck. Disseminated: also below it.\n- SLE follows in 25.4% of adults (556 of 2,188) and 30.0% of children (188 of 626). Risks: onset before age 10, ANA 1:320 or higher, disseminated lesions.\n- Thick or lip lesions carry a raised risk of squamous cell carcinoma: biopsy any that grows or breaks down.'),
    fact('Discoid lupus on Black skin', ['ct-dleblack'], 'Definite DLE was 5.4 times as common in Black as in white people in a US registry. In one clinic, Black patients had more:\n- pigment change (99 against 79%)\n- scalp disease (87 against 72%) and scarring hair loss (79 against 56%)\n- ear disease (59 against 45%).\nThe usual look is a white or pale center inside a dark brown rim. Part the hair, lift braids and wigs, look in both ear bowls. Pigment change alone is damage, not activity: treat what is thick, warm or scaly.', { updated: 'JCAD 2026' }),
    fact('Tumid, profundus, chilblain', ['ct-cle23', 'ct-dle24', 'ct-panped', 'ct-acr25'], '- Tumid: smooth, juicy plaques without scale or scar; ANA often negative; rarely SLE.\n- Profundus: sore lumps in the fat of cheek, upper arm or buttock that heal as dents. About half also have discoid lesions. A T-cell lymphoma of the fat is the mimic to exclude.\n- Chilblain: dusky, painful lumps on toes, fingers and ears in the cold; about 20% develop SLE. After warmth, topicals and antimalarials, ACR 2025 prefers pentoxifylline, a PDE5 inhibitor or a calcium channel blocker over immunosuppressants.'),
    fact('Which tests, and when to biopsy', ['ct-cle23', 'ct-dle24', 'ct-sle19'], 'Biopsy any scarring, unclear or treatment-resistant lesion: interface dermatitis with mucin. Take a second piece for immunofluorescence from an established lesion: positive in 50 to 90% of DLE.\nFor every new patient: ANA; if positive, anti-dsDNA, anti-Sm, anti-Ro, anti-La, C3, C4. Always blood count, creatinine and urine.\nRepeat history, exam, blood count and urine yearly. In a US cohort, 5% of people with CLE had SLE after 5 years, 10% after 10 and 23% after 25.'),
    fact('SLE classification in one paragraph', ['ct-sle19'], 'Entry: ANA of 1:80 or more, once. Then at least 10 points with at least one clinical item, counting only the highest item in each domain.\n- Skin: acute 6, subacute or discoid 4, oral ulcers 2, non-scarring hair loss 2.\n- Joints 6. Kidney 4 to 10. Serosa 5 or 6. Blood 3 or 4.\n- Anti-dsDNA or anti-Sm 6, low complement 3 or 4, antiphospholipid 2.\nSensitivity 96.1%, specificity 93.4%. A person with 8 points can have lupus and needs care all the same.'),
    fact('Treatment ladder', ['ct-acr25', 'ct-cle23', 'ct-eular23sle'], '- All: shade, clothing, SPF 50 broad-spectrum (tinted for dark skin), no smoking, vitamin D check.\n- Lesion: high-potency steroid for short bursts, tacrolimus 0.1% on the face, triamcinolone into thick plaques.\n- Hydroxychloroquine for nearly everyone.\n- Mild disease that persists: add quinacrine or switch to chloroquine before an immunosuppressant.\n- Moderate or severe: add methotrexate, mycophenolate, anifrolumab or belimumab.\n- Last: lenalidomide. Bullous lupus: dapsone, after a G6PD test.\n- Prednisone is a bridge: down to 5 mg a day or less within 6 months.', { updated: 'ACR 2025', varies: true }),
    fact('Hydroxychloroquine: dose and eyes', ['ct-acr25', 'ct-aao25', 'ct-hcqlabel'], 'Long-term average of 5 mg/kg of real weight a day or less, 400 mg at most. A 60 kg adult: 300 mg a day, given as 200 and 400 mg on alternate days.\n- Retinopathy at that dose: under 1% in 5 years, under 2% in 10, then rising.\n- Baseline eye exam with OCT and widefield autofluorescence, then yearly. The first 5 years can be skipped only without kidney disease, tamoxifen or a start after age 45.\n- Visual fields now only confirm a finding.\n- Children: no US label for lupus, tablets not below 31 kg, but standard care at the same mg/kg.', { updated: 'AAO October 2025', varies: true }),
    fact('New drugs at the end of 2026', ['ct-lavender', 'ct-amethyst'], '- Anifrolumab (blocks the interferon receptor): approved for SLE; since April 2026 also as a weekly 120 mg injection at home. In December 2026 the LAVENDER trial (339 adults with CLE after antimalarials) met its goal, a 70% fall in CLASI activity at week 24. Not yet approved for CLE.\n- Litifilimab (quiets plasmacytoid dendritic cells): AMETHYST (455 patients with CLE) met the same goal in December 2026; its two SLE trials failed. Not approved.\nNeither company has published response rates yet.', { updated: 'December 2026' }),
    fact('Neonatal lupus and the mother', ['ct-nledn', 'ct-chb18', 'ct-chb23', 'ct-patch', 'ct-duke'], 'Maternal anti-Ro crosses the placenta. The baby shows rings and "raccoon" eyes from birth to 3 months; they fade in 6 to 12 months. Half of the mothers feel well.\n- Complete heart block: about 2 in 100 first anti-Ro pregnancies, about 18 in 100 after an affected child. Most start in weeks 18 to 24 and do not reverse; 70% need a pacemaker by age 5.\n- Fetal heart scans from week 16 to 26.\n- Hydroxychloroquine 400 mg a day from week 10: 7.4% recurrence in the PATCH trial, no placebo group.\n- Baby with the rash: ECG, blood count, liver tests, sun protection, mild steroid.', { varies: true }),
  ],
  traps: [
    'Treating scaly rings as tinea for weeks without a KOH test, then missing SCLE and the drug behind it.',
    'Looking at the face only. Discoid lupus hides on the scalp and in the ear bowls.',
    'Dosing hydroxychloroquine by ideal weight, or 400 mg for everyone: a 50 kg woman is then 60% over.',
    'Calling a positive ANA "lupus". It opens the door and nothing more.',
    'Calling rosacea "malar rash": pustules, flushing and an involved nose tip argue for rosacea.',
    'Treating leftover pigment as active disease with more steroid, which thins the skin and pales it further.',
  ],
};
const Q1: Question[] = [
  Q(CL, 1, 1, ['ct-cle23', 'ct-sle19'], 'A 15-year-old girl with dark brown skin has warm, dusky, slightly swollen cheeks for 10 days. The folds beside the nose are clear. Two finger joints are swollen. Which test cannot wait for the next visit?', ['Patch testing with a standard series', 'Urine protein and creatinine', 'KOH scraping of the cheek', 'HLA-B27', 'Skin biopsy for mucin'], 'This is acute cutaneous lupus with arthritis, so SLE with silent kidney disease must be looked for the same day by urine and creatinine. KOH and patch tests address tinea and contact allergy, which would not spare the folds so neatly with arthritis. A biopsy may help later but changes nothing today.'),
  Q(CL, 2, 3, ['ct-cle23'], 'A 62-year-old man with light skin has scaly rings on the upper back and arms for 6 weeks; the face is clear. KOH is negative, anti-Ro is positive. Three months ago he began omeprazole and hydrochlorothiazide. Best first step?', ['Oral terbinafine 250 mg a day for 2 weeks', 'Methotrexate 15 mg weekly', 'Prednisone 60 mg a day', 'Stop both drugs and protect from sun', 'Phototherapy with NB-UVB'], 'This is subacute cutaneous lupus, drug-induced in up to one third; proton-pump inhibitors and thiazides are leading culprits. Terbinafine itself causes SCLE, and phototherapy can flare it. Methotrexate and prednisone come only if removal of the drug, topicals and antimalarials fail.'),
  Q(CL, 3, 0, ['ct-dle25'], 'A 9-year-old boy with brown skin has discoid lupus on scalp, arms and trunk, ANA 1:640, and feels well. His parents ask about systemic lupus. What do you say?', ['About 3 in 10 such children develop it', 'Skin lupus never becomes systemic', 'He already has it, since ANA is positive', 'Only children without ANA are at risk', 'It is excluded by a normal urine test'], 'In a 2025 systematic review 30.0% of children with DLE went on to SLE, and his early onset, high ANA titer and lesions below the neck raise the odds. Discoid lesions with ANA alone score 4 points, so he does not have SLE by definition. A normal urine today needs repeating every year.'),
  Q(CL, 4, 2, ['ct-acr25', 'ct-hcqlabel'], 'A woman with cutaneous lupus weighs 52 kg and has normal kidneys. Which hydroxychloroquine plan fits current advice?', ['400 mg every day', '6.5 mg/kg of ideal weight every day', '200 mg daily, 400 mg twice a week', 'Half a tablet of 200 mg daily', '600 mg daily for 4 weeks'], '5 mg/kg x 52 kg = 260 mg a day, or 1,820 mg a week: nine 200 mg tablets. Nine tablets are 200 mg on five days and 400 mg on two. 400 mg daily is 7.7 mg/kg, which raises retinal risk. The label says not to divide tablets, and the older 6.5 mg/kg ideal-weight rule has been dropped.'),
  Q(CL, 5, 4, ['ct-chb18', 'ct-chb23', 'ct-patch'], 'A healthy 30-year-old woman had a baby with complete heart block; she has anti-Ro. She plans another pregnancy. Which statement is correct?', ['The next baby carries a 2% risk', 'IV immunoglobulin every 3 weeks prevents it', 'Block is only possible after birth', 'Weekly prednisone is the standard', 'Hydroxychloroquine by week 10 is advised'], 'After one affected child the risk is about 18%, not the 2% of a first anti-Ro pregnancy. In PATCH, hydroxychloroquine 400 mg a day started by week 10 was followed by recurrence in 7.4%. Immunoglobulin failed in trials, and most blocks appear in weeks 18 to 24, which is why scans start at week 16.'),
  Q(CL, 6, 1, ['ct-sle19'], 'A 24-year-old woman has ANA 1:160, a malar rash, painless mouth ulcers and low C3 and C4. How many points does she have in the 2019 criteria?', ['8', '10', '12', '14'], 'Malar rash (6) and oral ulcers (2) share one domain, so only 6 count. Low C3 and C4 add 4, which makes 10 with a clinical item: she classifies. Adding the ulcers gives the wrong 12.'),
  Q(CL, 7, 2, ['ct-dleblack', 'ct-acr25'], 'A 41-year-old woman with very dark skin has three scalp plaques with stuck-on scale, a dark rim and a smooth white center without hair openings. What matters most in the next month?', ['Wait for hair regrowth in the center', 'Ketoconazole shampoo and review in 6 months', 'Steroid on active rims and an antimalarial', 'Tattoo the pale areas', 'Oral griseofulvin for 6 weeks'], 'This is scarring discoid lupus. Hair does not return where follicle openings are gone, so the goal is to stop the active rim now with potent or injected steroid plus hydroxychloroquine. Antifungals treat tinea, which leaves broken hairs and rarely a white scar with a dark rim. Cosmetic work waits until disease is quiet.'),
];
const F1 = FC(CL, [
  ['Three families of lupus-specific skin disease', 'Acute (malar), subacute (rings), chronic (discoid, tumid, profundus, chilblain).'],
  ['Malar rash: which spot is spared?', 'The nasolabial fold. On the hands: the knuckles.'],
  ['Antibody of subacute cutaneous lupus', 'Anti-Ro (SSA), about 70%.'],
  ['Four drug groups that cause SCLE', 'Proton-pump inhibitors, thiazides, calcium channel blockers, TNF inhibitors (also terbinafine).'],
  ['Discoid lupus to SLE', 'About 25% of adults and 30% of children.'],
  ['Any skin lupus to SLE at 5, 10 and 25 years', '5%, 10%, 23%.'],
  ['Hydroxychloroquine ceiling', '5 mg/kg of real weight a day on average, 400 mg at most.'],
  ['Eye checks on hydroxychloroquine', 'Baseline, then yearly; years 1 to 5 can be skipped only without risk factors.'],
  ['Heart block with anti-Ro', '2% in a first pregnancy, 18% after an affected child, 7.4% with hydroxychloroquine in PATCH.'],
  ['SLE 2019: entry and threshold', 'ANA 1:80 or more, then 10 points with at least one clinical item.'],
]);
const C1: CaseFile[] = [
  { id: `case-${CL}-1`, topic: CL, title: 'Raccoon eyes at 5 weeks', setting: 'Pediatric clinic, Orlando', src: ['ct-nledn', 'ct-chb18', 'ct-patch', 'ct-duke'], takeaway: 'Rings around a young infant\'s eyes: think of the mother\'s anti-Ro, get an ECG, and plan her next pregnancy.', steps: [
    { prompt: 'A 5-week-old girl with brown skin has scaly rings around both eyes and on the scalp, paler in the middle with a darker edge. They came after a week of beach walks. She feeds well. The mother feels healthy.', data: [{ label: 'Heart rate', value: '142/min' }, { label: 'KOH', value: 'negative' }, { label: 'Temperature', value: '36.9 °C' }], choices: [
      { text: 'Neonatal lupus', correct: true, feedback: 'Yes. Rings on sun-exposed face and scalp in the first 3 months. Half of the mothers have no symptoms.' },
      { text: 'Tinea faciei: start clotrimazole for 4 weeks', feedback: 'The usual misread. KOH is negative, and tinea is rare at 5 weeks.' },
      { text: 'Infantile seborrheic dermatitis', feedback: 'Greasy scale in folds and scalp, not rings round the eyes.' }] },
    { prompt: 'Which test do you do before she leaves?', choices: [
      { text: 'Skull film and an eye pressure check', feedback: 'Neither organ is the concern.' },
      { text: 'ECG', correct: true, feedback: 'Right. Second- or first-degree block can be silent. Add blood count, liver tests and Ro, La and U1RNP antibodies in mother and child.' },
      { text: 'Skin biopsy of the eyelid', feedback: 'Not needed when the picture and antibodies fit, and a poor site.' }] },
    { prompt: 'ECG is normal. ALT is mildly raised, platelets 118.', data: [{ label: 'ALT', value: '96 U/L', flag: 'high' }, { label: 'Platelets', value: '118 x10³/µL', flag: 'low' }, { label: 'Anti-Ro, mother and child', value: 'positive', flag: 'high' }], choices: [
      { text: 'Prednisone 2 mg/kg a day until antibodies are gone', feedback: 'Too much for mild changes that fade with the antibody.' },
      { text: 'Hydroxychloroquine for the baby', feedback: 'Not needed: the disease ends when maternal antibody clears.' },
      { text: 'Shade, hydrocortisone 1%, repeat blood in 2 to 4 weeks', correct: true, feedback: 'Yes. Rash and blood changes fade over 6 to 12 months. Fine vessels or pale marks can stay.' }] },
    { prompt: 'The mother asks about another baby.', choices: [
      { text: 'Risk is now higher: early hydroxychloroquine and heart scans from week 16', correct: true, feedback: 'Right. After a child with neonatal lupus the risk of heart block is about 18%. PATCH saw 7.4% with 400 mg a day started by week 10.' },
      { text: 'No special care, since the ECG was normal', feedback: 'A normal heart this time does not lower her next risk to zero.' },
      { text: 'She should not become pregnant again', feedback: 'Most pregnancies go well. Advise and monitor.' }] },
    { prompt: 'And the mother herself?', choices: [
      { text: 'Nothing now: she feels well and has no symptoms', feedback: 'Some of these mothers later develop Sjögren disease or lupus.' },
      { text: 'Start mycophenolate now', feedback: 'No disease to treat, and it harms a fetus.' },
      { text: 'Refer her for a rheumatology baseline', correct: true, feedback: 'Yes. Ask about dry eyes, joints and sun rash, check urine and blood, and repeat yearly.' }] }] },
  { id: `case-${CL}-2`, topic: CL, title: 'The barber noticed first', setting: 'Dermatology clinic', src: ['ct-dleblack', 'ct-dle25', 'ct-acr25', 'ct-aao25'], takeaway: 'Dark rim, white center, no follicle openings: discoid lupus. Treat the rim fast, check for SLE, dose by real weight.', steps: [
    { prompt: 'A 38-year-old man with very dark skin has two bald plaques on the scalp for 8 months. Their center is white and smooth, the rim dark brown with stuck-on scale. Where do you look next?', choices: [
      { text: 'Between the toes', feedback: 'Useful for tinea, not here.' },
      { text: 'In both ear bowls, on lips and face', correct: true, feedback: 'Right. Ear disease was seen in 59% of Black patients with DLE in one cohort.' },
      { text: 'Elbows, knees and gluteal cleft for silvery plaques', feedback: 'Psoriasis does not scar the scalp.' }] },
    { prompt: 'There is a plugged, scaly plaque in the left conchal bowl. How do you prove the diagnosis?', choices: [
      { text: 'Wood lamp', feedback: 'It shows some fungi and pigment loss, not lupus.' },
      { text: 'Punch the white center', feedback: 'You would get scar only.' },
      { text: 'Punch the active rim, plus a piece for immunofluorescence', correct: true, feedback: 'Yes. Interface dermatitis, follicular plugs, mucin; granular deposits in 50 to 90% of established lesions.' }] },
    { prompt: 'Discoid lupus is confirmed.', data: [{ label: 'ANA', value: '1:80', flag: 'high' }, { label: 'Anti-dsDNA', value: 'negative' }, { label: 'Urine protein/creatinine', value: '0.08 g/g' }, { label: 'White cells', value: '5,600/mm³' }, { label: 'Weight', value: '84 kg' }], choices: [
      { text: 'Skin-limited now; 4 points, repeat the check yearly', correct: true, feedback: 'Right. Discoid lesions give 4 of the 10 points. About 25% of adults with DLE develop SLE.' },
      { text: 'SLE, because ANA is positive', feedback: 'ANA is only the entry ticket.' },
      { text: 'Lupus nephritis: biopsy the kidney and start mycophenolate', feedback: 'The urine is normal.' }] },
    { prompt: 'Which first treatment?', choices: [
      { text: 'Hydrocortisone 1% cream', feedback: 'Too weak for a scarring scalp plaque.' },
      { text: 'Clobetasol to the rims plus hydroxychloroquine', correct: true, feedback: 'Yes, or triamcinolone injected into the rim. Add tinted SPF 50, a hat, and help to stop smoking.' },
      { text: 'Minoxidil 5% foam and a hair transplant next month', feedback: 'Grafts die in active lupus, and minoxidil does not stop it.' }] },
    { prompt: 'He weighs 84 kg, eGFR 92, age 38. Dose and eyes?', choices: [
      { text: '200 mg daily, no baseline, eye exam only if he sees poorly', feedback: 'Retinopathy is silent until it is lasting.' },
      { text: '600 mg daily for a faster effect', feedback: '7 mg/kg and over the label maximum.' },
      { text: '400 mg daily, baseline eye exam, yearly from year 5', correct: true, feedback: 'Right. 5 x 84 = 420, held at 400 mg. No risk factor, so yearly checks may wait until year 5.' }] }] },
];
/* ───────────── 2. dermatomyositis ───────────── */
const DM = 'dermatomyositis';
const T2: Topic = {
  id: DM, name: 'Dermatomyositis', short: 'Dermatomyositis', pillar: 'systemic', hue: 300, icon: 'Activity',
  oneLiner: 'Read eyelids, knuckles, cuticles and scalp, test muscle, lungs and swallowing, and let the antibody set the cancer plan.',
  bigIdeas: [
    'The skin makes the diagnosis, even with normal strength and normal CK: one in five adults has no muscle disease.',
    'Gottron papules sit ON the knuckles; lupus takes the skin BETWEEN them.',
    'On dark skin look for darker or paler patches and swelling of the lids, not for a lilac color.',
    'MDA5: ulcers, sore palms, little weakness, and a lung disease that can kill within weeks.',
    'Adults need a planned cancer search; children do not. Children get calcium in the skin instead.',
    'Itch, above all of the scalp, is a main complaint and a common reason for the wrong diagnosis.',
  ],
  tools: ['dm-antibody', 'nailfold'],
  facts: [
    fact('Words you need', ['ct-dmguide24', 'ct-dm25'], '- Gottron papules: flat-topped, violet to brown papules over finger joints. Gottron sign: flat color change over knuckles, elbows or knees.\n- Heliotrope: dusky violet color, often with swelling, of the upper eyelids.\n- Shawl sign: nape, shoulders and upper back. V sign: neck and upper chest. Holster sign: outer hips and thighs.\n- Poikiloderma: mixed pale and dark specks, fine vessels and thin skin in old areas.\n- Mechanic\'s hands: cracked, scaly sides of thumb and index finger.\n- Amyopathic: typical skin, no weakness and normal muscle tests for 6 months or more. Hypomyopathic: tests abnormal, no weakness.\n- Calcinosis: calcium deposits in skin or deeper.\n- ILD: interstitial lung disease.'),
    fact('What drives it', ['ct-dm25', 'ct-dmab24'], 'An interferon-driven attack on small vessels, muscle and the basal layer of the skin. Sunlight, infections and, in adults, a tumor can start it. One antibody per patient is the rule, and it predicts the pattern.'),
    fact('Where to look, in order', ['ct-dmguide24'], '- Eyelids and cheeks, the fold beside the nose included.\n- Scalp: violet, scaly, very itchy, hair thinning.\n- V of the neck, nape, shoulders, outer thighs.\n- Knuckles, elbows, knees.\n- Cuticles: thick, ragged, with visible loops and black dots of old blood.\n- Palms and sides of the fingers.\nThen ask: "Can you wash your hair, climb stairs, swallow bread?"'),
    fact('Dermatomyositis on dark skin', ['ct-dmdark'], 'In a review of 100 published cases, pigment change (darker or paler) was more common than erythema, about 10% were first given another name (hypertrophic lichen planus, allergy, infection), and nailfold loops were harder to see.\nPractical: compare the lids with the forehead, look for gray-violet or dark brown swelling, feel the knuckle papules, use oil and strong light at the nailfold.', { updated: '2025' }),
    fact('Work-up for everyone', ['ct-dmguide24', 'ct-imacs23'], '- Muscle: strength of hips, shoulders and neck; CK, aldolase, AST, ALT, LDH. If unclear: MRI of the thighs.\n- Skin biopsy: interface dermatitis with mucin, the same as lupus. The site and the hands tell them apart.\n- Full myositis antibody panel.\n- Lungs at diagnosis: lung function and high-resolution CT (ACR 2023). A chest film is not a screening test for ILD.\n- Swallowing test if there is any choking.'),
    fact('Five antibodies to know', ['ct-dmab24', 'ct-dmab19', 'ct-dmguide24'], '- Mi-2: classic rash, high CK, good response.\n- TIF1-γ: wide rash, palate patch, little ILD; cancer in about 30% of adults within 3 years.\n- NXP2: severe weakness, swelling, calcinosis; cancer in adults.\n- MDA5: ulcers (up to 82%), sore palm papules, few muscle signs, ILD in 42 to 100%.\n- SAE: rash first, then trouble swallowing; ILD in 42% and cancer in 21% of 46 reported cases.\nAnti-Jo-1 marks a neighbor, antisynthetase syndrome: mechanic\'s hands, ILD, arthritis, Raynaud.'),
    fact('MDA5 is an emergency of the lung', ['ct-dmguide24', 'ct-dmab24'], 'Rapidly progressive ILD is more than 20 times as likely as without the antibody. Warning signs: age over 50, high ferritin, high LDH, low lymphocytes, falling oxygen on walking.\nTreat at once with three drugs together (high-dose steroid, calcineurin inhibitor, cyclophosphamide): 85% alive at 12 months, against 33% when drugs were added one by one. Tofacitinib, immunoglobulin and plasma exchange are used as well.'),
    fact('Cancer: who gets which search', ['ct-imacs23'], 'High-risk factors: dermatomyositis itself, TIF1-γ, NXP2, onset after 40, active disease despite treatment, moderate or severe dysphagia, skin necrosis.\nIntermediate: amyopathic disease, Mi-2, MDA5, SAE1, male sex.\n- High risk (two or more high factors): basic and enhanced sets now, basic set yearly for 3 years.\n- Moderate (one high or two intermediate): both sets once.\n- Standard: basic set once.\nEnhanced set: CT of neck, chest, abdomen and pelvis, plus cervical, breast, prostate, ovarian and stool tests as they apply. PET-CT may serve as one single test for TIF1-γ after 40 with another high-risk clinical factor.', { updated: 'IMACS 2023' }),
    fact('Juvenile dermatomyositis', ['ct-jdm24', 'ct-dmguide24', 'ct-dmab24'], '1.9 to 4.1 new cases per million children a year in the US and UK.\n- Antibodies: TIF1-γ 16 to 35%, NXP2 15 to 25%, MDA5 7% (30% in Japan), Mi-2 4 to 10%.\n- TIF1-γ is not tied to cancer in children: no tumor panel.\n- Calcinosis is mainly a childhood problem, linked to NXP2 and late treatment; about 4% of adults have it.\n- Severe disease: skin ulcers, trouble swallowing, general edema, gut bleeding. Admit.'),
    fact('Treating children', ['ct-jdmshare', 'ct-jdm24'], 'Start both at once, since delay breeds calcium:\n- High-dose steroid, oral or IV pulses, then taper.\n- Methotrexate 15 to 20 mg/m² a week, at most 40 mg, under the skin at first.\n- Stubborn skin or muscle: IV immunoglobulin; mycophenolate, rituximab or a JAK inhibitor in specialist hands.\n- Sunblock every day, physiotherapy, vaccines before heavy immunosuppression.\n- Think about stopping after at least 1 year of remission without steroid.'),
    fact('Treating adults', ['ct-dmguide24', 'ct-proderm', 'ct-dm25'], '- Muscle or lung disease: prednisone 0.5 to 1 mg/kg a day plus methotrexate, mycophenolate (3 g a day in many who cleared) or azathioprine from the start.\n- Skin: sun protection, potent topical steroid or tacrolimus, then methotrexate or mycophenolate.\n- Hydroxychloroquine: 11.5% of patients with dermatomyositis get a drug rash from it, far more than in lupus.\n- IV immunoglobulin 2 g/kg every 4 weeks (ProDERM, 95 adults): response in 79% against 44% at week 16 (difference 35 points, 95% CI 17 to 53). Six of nine related serious events were clots.'),
    fact('Nailfold loops', ['ct-capstage22', 'ct-capfast24', 'ct-dmdark'], 'Normal: 7 or more even hairpins per mm.\nDermatomyositis: loops lost, wide loops, bleeds and many bushy, branched ones. It overlaps with scleroderma, so read it with the rest of the patient.\nGiant loop: one limb wider than 50 µm. A single one is abnormal. Loops tend to recover as the disease settles.'),
  ],
  traps: [
    'Calling the itchy, scaly scalp seborrheic dermatitis or psoriasis for a year.',
    'Waiting for weakness or a high CK before saying the name.',
    'A chest film to "clear" the lungs. Order lung function and CT.',
    'Normal muscles plus finger ulcers: that is the MDA5 picture, not mild disease.',
    'A cancer panel for a child, or none for an adult over 40.',
    'Reading eyelid swelling as allergy when the knuckles and cuticles were never looked at.',
  ],
};
const Q2: Question[] = [
  Q(DM, 1, 2, ['ct-dmguide24', 'ct-dmdark'], 'A 52-year-old woman with very dark skin has an itchy scaly scalp and dark, puffy upper eyelids for 3 months. Flat dark papules lie over the finger joints. CK is normal. Most likely?', ['Allergic contact dermatitis', 'Acute cutaneous lupus', 'Amyopathic dermatomyositis', 'Hypertrophic lichen planus', 'Scalp psoriasis with blepharitis'], 'Lids, scalp and papules on the knuckles make dermatomyositis, and about 20% have no muscle disease. Lupus takes the skin between the knuckles. Lichen planus and allergy are the usual false names on dark skin, but neither explains lids, scalp and knuckles together.'),
  Q(DM, 2, 0, ['ct-dmguide24', 'ct-dmab24'], 'A 44-year-old man has painful dusky papules in the palm creases, punched-out ulcers on the knuckles, fever and a dry cough for 2 weeks. Strength is normal. Which antibody do you expect?', ['Anti-MDA5', 'Anti-Mi-2', 'Anti-TIF1-γ', 'Anti-SAE1', 'Anti-centromere'], 'Ulcers, sore palmar papules, no weakness and lung symptoms are the anti-MDA5 picture, with ILD in 42 to 100%. Mi-2 brings high CK and classic rash. TIF1-γ brings wide rash and cancer with little ILD. He needs CT and lung function now.'),
  Q(DM, 3, 4, ['ct-imacs23'], 'A 61-year-old woman has new dermatomyositis with anti-TIF1-γ. Which cancer plan follows the 2023 guideline?', ['Basic blood tests and a chest film once, no CT or endoscopy', 'No search unless she loses weight', 'Colonoscopy alone', 'Tumor markers every month', 'Basic and enhanced sets, basic yearly for 3 years'], 'She has at least three high-risk factors (dermatomyositis, TIF1-γ, age over 40), so high risk: both sets now and the basic set each year for 3 years. A basic set alone is for standard risk. Waiting for symptoms misses treatable tumors; PET-CT may replace the first round in some cases like hers.'),
  Q(DM, 4, 1, ['ct-jdm24', 'ct-jdmshare'], 'A 7-year-old girl with light brown skin tires on stairs and has violet lids and scaly papules on knuckles. CK is 2,300 U/L; anti-NXP2 is positive. Besides steroid, what starts now?', ['CT of chest, abdomen and pelvis for tumor', 'Weekly methotrexate', 'Hydroxychloroquine alone', 'Rituximab', 'Nothing until steroid has failed for 3 months'], 'Steroid plus methotrexate (15 to 20 mg/m² weekly) is the first-line pair in juvenile disease. NXP2 in a child points to calcinosis, which early control may prevent, not to cancer. Rituximab is for resistant disease, and waiting 3 months costs muscle.'),
  Q(DM, 5, 3, ['ct-proderm'], 'You consider IV immunoglobulin for an adult with resistant dermatomyositis. Which statement about ProDERM is right?', ['It compared IVIG with rituximab', 'Response was equal in both arms', 'The dose was 0.4 g/kg once', 'Related serious events included clots', 'It enrolled only children with calcinosis'], 'ProDERM gave 95 adults 2 g/kg every 4 weeks or placebo: 79% against 44% responded at week 16. Six of the nine related serious events were thromboembolic, so weigh clot risk, infuse slowly and hydrate. It had no rituximab arm and no children.'),
  Q(DM, 6, 1, ['ct-dmguide24', 'ct-imacs23'], 'Which test set screens a newly diagnosed adult with dermatomyositis for interstitial lung disease?', ['Chest film and pulse oximetry at rest', 'Lung function and high-resolution CT', 'Six-minute walk alone', 'Bronchoscopy with lavage', 'Serum KL-6 only'], 'The 2023 ACR guidance advises lung function with diffusion capacity and high-resolution CT at diagnosis. A chest film misses early fibrosis, and walk tests or bronchoscopy are not screening tools. The chest film in the cancer set does not count for this purpose.'),
];
const F2 = FC(DM, [
  ['Gottron papules', 'Flat-topped violet to brown papules over the finger joints.'],
  ['Heliotrope', 'Dusky violet color and swelling of the upper lids; on dark skin often gray-brown.'],
  ['Shawl, V and holster signs', 'Nape and shoulders; front of neck and chest; outer hips and thighs.'],
  ['Knuckles: lupus or dermatomyositis?', 'Dermatomyositis on the joints, lupus between them.'],
  ['Share of adults without muscle disease', 'About 20% (clinically amyopathic).'],
  ['MDA5 in three words', 'Ulcers, palms, lungs.'],
  ['TIF1-γ in adults and in children', 'Adults: cancer in about 30% within 3 years. Children: wide rash, no cancer link.'],
  ['NXP2', 'Weakness, swelling, calcinosis; a high-risk cancer factor in adults.'],
  ['IMACS high risk', 'Two or more high-risk factors: basic plus enhanced set, basic yearly for 3 years.'],
  ['Methotrexate in juvenile dermatomyositis', '15 to 20 mg/m² once a week, at most 40 mg, under the skin at first.'],
]);
const C2: CaseFile[] = [
  { id: `case-${DM}-1`, topic: DM, title: 'She stopped climbing', setting: 'Pediatric clinic', src: ['ct-jdm24', 'ct-jdmshare', 'ct-dmdark', 'ct-dmab24'], takeaway: 'Child who tires, puffy dark lids, scaly knuckles: juvenile dermatomyositis. Steroid and methotrexate together, no cancer panel.', steps: [
    { prompt: 'A 6-year-old girl with dark brown skin no longer climbs at the playground. Her eyelids look darker and puffy, called "allergies" for 2 months. What do you examine next?', data: [{ label: 'Temperature', value: '37.1 °C' }, { label: 'Weight', value: '20 kg' }, { label: 'Height', value: '115 cm' }], choices: [
      { text: 'Knuckles, elbows, knees and cuticles', correct: true, feedback: 'Yes. Pale and dark flat papules over the knuckles and ragged cuticles settle it.' },
      { text: 'Nasal turbinates', feedback: 'Would keep her on the allergy track.' },
      { text: 'Skin prick tests to house dust, pollen and pets', feedback: 'Allergy does not weaken hips.' }] },
    { prompt: 'She has flat pale papules on the knuckles and uses her hands to rise from the floor. Which finding would make you admit her today?', choices: [
      { text: 'Itch at night', feedback: 'Common and unpleasant, not dangerous.' },
      { text: 'Rash worse after sun', feedback: 'Expected.' },
      { text: 'Choking on liquids or a nasal voice', correct: true, feedback: 'Right. Throat muscle weakness risks aspiration. Skin ulcers, wide edema and gut bleeding are the other alarms.' }] },
    { prompt: 'No alarm signs. Blood is back.', data: [{ label: 'CK', value: '1,850 U/L', flag: 'high' }, { label: 'LDH', value: '610 U/L', flag: 'high' }, { label: 'AST', value: '118 U/L', flag: 'high' }, { label: 'Antibody', value: 'TIF1-γ', flag: 'high' }], choices: [
      { text: 'Whole-body CT or PET-CT to look for a hidden tumor', feedback: 'That link holds in adults, not in children. Spare her the radiation.' },
      { text: 'Lung function, infection screen, vaccines review', correct: true, feedback: 'Yes. Before immunosuppression check hepatitis, tuberculosis and varicella immunity. Add MRI of the thighs if in doubt.' },
      { text: 'Liver biopsy for the raised AST', feedback: 'AST comes from muscle too: CK is the clue.' }] },
    { prompt: 'Her surface is 0.80 m² (115 cm, 20 kg). Which methotrexate order fits?', choices: [
      { text: '12 to 16 mg once a week under the skin, with folic acid', correct: true, feedback: '15 to 20 mg/m² x 0.80 m² = 12 to 16 mg weekly, with high-dose steroid tapered over months.' },
      { text: '12 mg once a day', feedback: 'Daily methotrexate is a lethal error. Write the weekday on the order.' },
      { text: '2.5 mg a week', feedback: 'A fraction of the working dose.' }] },
    { prompt: 'A year later she is strong. Two hard white lumps sit over the elbows.', choices: [
      { text: 'Warts: freeze them', feedback: 'Freezing would ulcerate them.' },
      { text: 'Gout: check uric acid and start colchicine every day', feedback: 'Not in a 7-year-old after dermatomyositis.' },
      { text: 'Calcinosis: look for active disease and step up', correct: true, feedback: 'Yes. Calcium often marks disease that smolders. It can follow any subtype, NXP2 most of all.' }] }] },
  { id: `case-${DM}-2`, topic: DM, title: 'Mild rash, bad lungs', setting: 'Emergency department', src: ['ct-dmguide24', 'ct-dmab24', 'ct-imacs23'], takeaway: 'Ulcers on the knuckles and sore palms without weakness: MDA5. Image the lungs today and treat with three drugs at once.', steps: [
    { prompt: 'A 49-year-old man with brown skin has had sore palms and small ulcers over two knuckles for 5 weeks. He is short of breath on stairs since Sunday. Strength is full.', data: [{ label: 'SpO₂ at rest', value: '95%' }, { label: 'SpO₂ after 1 minute of walking', value: '87%', flag: 'low' }, { label: 'CK', value: '140 U/L' }], choices: [
      { text: 'Hand eczema with bronchitis: clobetasol and azithromycin', feedback: 'Eczema does not punch holes in knuckles or drop the oxygen.' },
      { text: 'Anti-MDA5 dermatomyositis with lung disease', correct: true, feedback: 'Yes. Ulcers and papules in the palm creases, no weakness, falling oxygen.' },
      { text: 'Endocarditis with Janeway lesions', feedback: 'Janeway spots are painless. Blood cultures are fair, but this fits better.' }] },
    { prompt: 'Which test comes first?', choices: [
      { text: 'Muscle biopsy of the deltoid', feedback: 'Muscle is not the problem.' },
      { text: 'Outpatient lung function in 3 weeks', feedback: 'He may not have 3 weeks.' },
      { text: 'High-resolution chest CT now', correct: true, feedback: 'Right. Add ferritin, LDH, lymphocytes, myositis panel, and infection tests before treatment.' }] },
    { prompt: 'CT shows ground-glass change in both lungs.', data: [{ label: 'Ferritin', value: '2,900 ng/mL', flag: 'high' }, { label: 'LDH', value: '480 U/L', flag: 'high' }, { label: 'Lymphocytes', value: '520/µL', flag: 'low' }], choices: [
      { text: 'Admit: steroid, calcineurin inhibitor and cyclophosphamide together', correct: true, feedback: 'Yes. Survival at 12 months was 85% with triple therapy from the start, 33% with stepwise adding.' },
      { text: 'Prednisone 20 mg and review in a month', feedback: 'Stepwise care fails in this form.' },
      { text: 'Hydroxychloroquine and sunscreen', feedback: 'Skin care only, while the lungs scar.' }] },
    { prompt: 'He is stable. Which cancer plan fits a man of 49 with amyopathic, MDA5 disease and skin ulcers?', choices: [
      { text: 'None, because MDA5 excludes cancer', feedback: 'It does not. It is an intermediate factor.' },
      { text: 'Basic and enhanced sets, then basic yearly for 3 years', correct: true, feedback: 'Right. Two high factors (age over 40, skin ulcers) put him in the high group whatever the antibody.' },
      { text: 'Basic set only', feedback: 'That is for standard risk.' }] }] },
];
/* ───────────── 3. scleroderma and morphea ───────────── */
const SS = 'scleroderma';
const T3: Topic = {
  id: SS, name: 'Scleroderma and morphea', short: 'Scleroderma', pillar: 'systemic', hue: 215, icon: 'Hand',
  oneLiner: 'Two diseases with hard skin: systemic sclerosis starts in the fingers with Raynaud, morphea starts anywhere and spares them.',
  bigIdeas: [
    'Thick fingers plus Raynaud means systemic sclerosis until proven otherwise. Hard skin with free fingers and no Raynaud means morphea or a mimic.',
    'Raynaud in a teenager with a clean nailfold and a negative ANA is harmless; puffy fingers with an antibody are not.',
    'Limited or diffuse is read off the elbows and knees; the antibody then tells you which organ to watch.',
    'New high blood pressure in diffuse disease is renal crisis: ACE inhibitor within hours, no waiting.',
    'Most childhood morphea is linear. It cripples joints, limbs and faces, so it gets methotrexate, not just cream.',
    'A line on the forehead of a child needs an MRI of the head and repeated slit-lamp exams, symptoms or not.',
  ],
  tools: ['raynaud-path', 'ssc-criteria', 'morphea-map'],
  facts: [
    fact('Words you need', ['ct-mrss17', 'ct-ssc13', 'ct-share19'], '- Scleroderma: "hard skin", an umbrella word. Systemic sclerosis (SSc) is the disease with organ involvement; morphea (localized scleroderma) stays in skin and the tissue under it.\n- Sclerodactyly: tight, thick skin of the fingers. Puffy fingers: the swollen stage before.\n- Raynaud phenomenon: attacks of white, blue, then red fingers in cold or stress.\n- Limited SSc: thick skin only below elbows and knees, with or without the face. Diffuse SSc: upper arms, thighs or trunk too.\n- mRSS: skin score, 17 sites, 0 to 3 each, 51 at most.\n- En coup de sabre: linear morphea of forehead and scalp. Parry-Romberg: wasting of half the face.\n- LoSCAT: morphea score with separate activity and damage parts.'),
    fact('Three processes', ['ct-eular23ssc', 'ct-capstage22'], 'Small vessels are injured first (Raynaud, nailfold change), antibodies appear, and fibroblasts then lay down too much collagen. Vessel disease gives finger ulcers, pulmonary arterial hypertension and renal crisis; fibrosis gives hard skin and stiff lungs. In morphea the same collagen is made in one patch, without the vessel disease.'),
    fact('Raynaud: sort it in five minutes', ['ct-vedoss21', 'ct-capfast24'], 'Primary: starts young, both hands, no ulcers, normal nailfold, negative ANA.\nSecondary clues: start in later life, one hand, puffy fingers, ulcers or pits, abnormal nailfold, positive ANA.\nVEDOSS followed 254 people with Raynaud at scleroderma clinics for 5 years:\n- 52% progressed to systemic sclerosis overall\n- about 11% if ANA was negative\n- about 94% with a scleroderma antibody and puffy fingers.\nOn dark skin, white looks ash-gray and blue looks slate: look at nail beds and palms.'),
    fact('2013 criteria: 9 points', ['ct-ssc13'], '- Thick skin of both hands past the knuckles: 9, enough alone.\n- Puffy fingers 2 or sclerodactyly 4. Fingertip ulcers 2 or pitting scars 3.\n- Telangiectasia 2, abnormal nailfold 2, lung fibrosis or pulmonary arterial hypertension 2, Raynaud 2, scleroderma antibody 3.\nNot for people whose fingers are spared or who have a better explanation. Early disease often scores under 9 and still needs follow-up.'),
    fact('Antibody and organ', ['ct-sscab23', 'ct-src14'], '- Centromere: limited skin, pulmonary arterial hypertension.\n- Topoisomerase I (Scl-70): diffuse skin, lung fibrosis.\n- RNA polymerase III: diffuse skin, renal crisis in about a third, and cancer near the start of disease.\n- U3-RNP: diffuse skin, pulmonary arterial hypertension, muscle.\n- PM-Scl: limited skin, muscle.\nA patient seldom has two. Multiplex Scl-70 tests give false positives: confirm a weak one by immunodiffusion.'),
    fact('Skin signs beyond thickness', ['ct-ssc13', 'ct-mrss17', 'ct-mimic09'], 'Beaked nose, small mouth with furrows, mat-like telangiectasia on face and hands, calcium lumps in fingertips, fingertip pits.\nOn dark skin a "salt and pepper" pattern is typical: pale skin with dark dots around the hair follicles on chest, neck and shins. It can be taken for vitiligo; pinch the skin.\nScore by feel, not by shine: 1 folds easily, 2 is hard to fold, 3 cannot be folded. A change of 4 points or more is usually real.', { varies: true }),
    fact('Scleroderma renal crisis', ['ct-src14', 'ct-eular23ssc'], '4 to 6% of people with SSc, under 2% of those with limited skin disease.\n- Above 150/90 mmHg in 90%; 10% have normal pressure.\n- Headache, blurred vision, rising creatinine, hemolysis with fragments, low platelets.\n- Prednisone 15 mg a day or more: odds ratio 4.37.\n- Start an ACE inhibitor at once (captopril, raised quickly) and keep it even if creatinine climbs. One-year survival 76% with, 15% without.\n- Half need dialysis; up to a third come off it within 2 years.\nPrevention: home blood pressure in early diffuse disease. An ACE inhibitor as a preventive is not advised.'),
    fact('Treatment by organ', ['ct-eular23ssc'], '- Raynaud: warmth, no smoking, nifedipine; then a PDE5 inhibitor; IV iloprost if severe.\n- Finger ulcers: PDE5 inhibitor or IV iloprost; bosentan to prevent new ones.\n- Skin: methotrexate, mycophenolate or rituximab; tocilizumab in early, inflamed diffuse disease.\n- Lung fibrosis: mycophenolate, cyclophosphamide, rituximab, nintedanib or tocilizumab.\n- Pulmonary arterial hypertension: PDE5 inhibitor plus endothelin blocker from the start.\n- Reflux: proton-pump inhibitor.', { updated: 'EULAR 2023, printed 2025' }),
    fact('Morphea: types and look', ['ct-zulian06', 'ct-share19'], 'Active: a violet or dusky rim around a firm, waxy, ivory center. Later: soft, brown or pale, thin, hairless. On dark skin the rim is gray-violet and the end stage very dark or very pale.\nIn 750 children: linear 65%, plaque 26%, generalized 7%, deep 2%, mixed 15%. Average 18 months from start to diagnosis.\nANA was positive in 42% and does not mean systemic disease. Morphea does not turn into systemic sclerosis.'),
    fact('Morphea in children: what to check', ['ct-share19', 'ct-jlseye07', 'ct-ecds21'], '- Score, photos and an outline at each visit.\n- Every joint, jaw included; limb length and girth.\n- Eyes: 3.2% of 750 children had eye disease, 14.2% with en coup de sabre. The uveitis was silent and one-sided. Slit lamp at diagnosis for all; every 3 to 4 months for 3 years with facial disease.\n- Head or face: MRI at diagnosis. In a series of 14, nine had neurologic signs and six had seizures.\n- Teeth and jaw review.', { varies: true }),
    fact('Morphea treatment', ['ct-share19'], '- Single shallow plaque: potent topical steroid or tacrolimus, UVA1.\n- Linear, deep, generalized, facial or over a joint, and active: methotrexate 15 mg/m² once a week, with prednisone 1 to 2 mg/kg a day for 2 to 3 months or IV methylprednisolone pulses.\n- Keep methotrexate at least 12 months after it works; stop only after a year of quiet without steroid.\n- Not enough: mycophenolate 500 to 1,000 mg/m² a day.\n- Physiotherapy from day 1.', { updated: 'SHARE 2019' }),
    fact('Mimics: ask about fingers and Raynaud', ['ct-mimic09', 'ct-ef25'], '- Eosinophilic fasciitis: sudden swelling, then dimpled hard forearms and calves, a groove along the veins, hands free, no Raynaud. Biopsy down to fascia; prednisone about 1 mg/kg a day, often with methotrexate. Look for blood disease.\n- Scleredema: neck and upper back, hands free; diabetes, infection or a monoclonal protein.\n- Scleromyxedema: waxy papules in rows, face and hands, monoclonal protein.\n- Nephrogenic systemic fibrosis: limbs, kidney failure and gadolinium; face free.\n- Graft-versus-host disease: after a transplant.'),
  ],
  traps: [
    'Giving prednisone 40 mg for "joint pain" in early diffuse disease. It is linked with renal crisis.',
    'Stopping the ACE inhibitor because creatinine rose. In renal crisis you keep going.',
    'Calling every child with a positive ANA and morphea "systemic".',
    'A cream for a linear band over the knee.',
    'Waiting for eye pain before a slit lamp. This uveitis is silent.',
    'Taking salt-and-pepper skin for vitiligo without pinching it.',
  ],
};
const Q3: Question[] = [
  Q(SS, 1, 3, ['ct-vedoss21', 'ct-capfast24'], 'A 15-year-old girl with light brown skin has had white, then blue fingers on both hands in the cold for a year. She has no ulcers, ANA is negative, and the nailfold shows 9 even loops per mm. What now?', ['Echocardiogram and chest CT', 'Start bosentan', 'Weekly methotrexate', 'Warmth and reassurance', 'Repeat ANA every 3 months'], 'Young start, both hands, normal nailfold and negative ANA make primary Raynaud. In VEDOSS even clinic patients without ANA progressed in only about 11%, and she comes from a far lower-risk group. Bosentan prevents digital ulcers in systemic sclerosis, and organ scans belong to secondary disease.'),
  Q(SS, 2, 1, ['ct-src14', 'ct-eular23ssc'], 'A 47-year-old man with diffuse systemic sclerosis for 1 year and anti-RNA polymerase III has a headache. Pressure is 198/112 mmHg, creatinine 2.4 mg/dL, platelets 96. Best first drug?', ['Methylprednisolone 1 g', 'Captopril', 'Labetalol alone', 'Heparin', 'Furosemide'], 'This is scleroderma renal crisis. An ACE inhibitor started at once lifted 1-year survival from 15% to 76% in historical comparison, and it continues even if creatinine rises further. Steroid is a risk factor, not a cure. Labetalol does not treat the renin-driven cause.'),
  Q(SS, 3, 0, ['ct-ssc13'], 'A 53-year-old woman has Raynaud, puffy fingers, giant loops in the nailfold and anti-centromere antibody. Lungs are normal. How many points in the 2013 criteria?', ['9', '7', '11', '6'], 'Raynaud 2, puffy fingers 2, nailfold 2, antibody 3: 9 points, so she classifies. Eleven would need sclerodactyly (4) in place of puffy fingers. Seven leaves out one of the 2-point items.'),
  Q(SS, 4, 4, ['ct-share19', 'ct-jlseye07'], 'A 7-year-old boy with brown skin has a sunken, shiny line from the left brow into the scalp with hair loss, still extending. He feels well. Which plan is right?', ['Clobetasol cream and review in a year', 'Fat grafting now', 'MRI only if seizures start', 'Reassure: it stops by itself', 'Head MRI, slit lamp, methotrexate'], 'Active en coup de sabre needs an MRI at diagnosis without waiting for symptoms, a slit lamp because uveitis is silent (eye disease in 14%), and methotrexate with a steroid bridge. A cream cannot reach it, and grafting waits for years of quiet.'),
  Q(SS, 5, 2, ['ct-ef25', 'ct-mimic09'], 'A 40-year-old man has swollen, then hard, dimpled forearms and calves 3 weeks after a marathon. Lifting the arm shows a groove along the veins. Hands are soft, no Raynaud, ANA negative, eosinophils raised. Next step?', ['Anti-Scl-70 and centromere every month', 'Captopril at low dose', 'MRI, then biopsy down to fascia', 'Punch biopsy 3 mm of the hand', 'Gadolinium chelation'], 'Groove sign, dimpled skin and free hands point to eosinophilic fasciitis. MRI shows the thick fascia and guides a full-thickness biopsy; a shallow punch misses it. Systemic sclerosis starts in the fingers with Raynaud, and captopril treats renal crisis.'),
  Q(SS, 6, 0, ['ct-mrss17', 'ct-sscab23'], 'A woman with Raynaud has thick skin on fingers, hands, forearms and face. Upper arms, thighs and trunk are soft. Anti-centromere is positive. What do you watch for most?', ['Pulmonary arterial hypertension', 'Scleroderma renal crisis', 'Erosive arthritis', 'Rapid spread of thick skin to the trunk', 'Uveitis'], 'Skin below the elbows plus the face is limited disease, and centromere antibody goes with pulmonary arterial hypertension, often after years: yearly echo and lung function. Renal crisis affects under 2% of limited disease and follows RNA polymerase III. Uveitis belongs to childhood morphea.'),
  Q(SS, 7, 3, ['ct-zulian06', 'ct-share19'], 'Parents of a 9-year-old with a firm ivory band over the back of the thigh and knee read that she will get "scleroderma of the organs". ANA is 1:160. What is true?', ['A third develop lung fibrosis', 'A positive ANA proves systemic sclerosis already', 'She needs a yearly echocardiogram', 'The real danger is the knee and leg growth', 'Creams will be enough'], 'Linear morphea is the commonest childhood type (65%) and ANA is positive in 42% without systemic disease. It does not turn into systemic sclerosis, but it can lock the knee and shorten the leg. That is why active disease gets methotrexate and physiotherapy, not creams alone.'),
];
const F3 = FC(SS, [
  ['Limited against diffuse systemic sclerosis', 'Limited: only below elbows and knees, with or without face. Diffuse: also upper arms, thighs or trunk.'],
  ['2013 criteria threshold, and the item that is enough alone', '9 points; thick skin of both hands past the knuckles.'],
  ['Three scleroderma antibodies', 'Centromere, topoisomerase I (Scl-70), RNA polymerase III.'],
  ['First drug in renal crisis', 'An ACE inhibitor (captopril), at once.'],
  ['Steroid dose linked to renal crisis', 'Prednisone 15 mg a day or more.'],
  ['First drug for Raynaud', 'Nifedipine or a relative.'],
  ['Giant capillary', 'A loop with one limb wider than 50 µm.'],
  ['Commonest morphea in childhood', 'Linear, 65%.'],
  ['En coup de sabre: two tests for every child', 'MRI of the head and slit-lamp exam.'],
  ['Methotrexate in childhood morphea', '15 mg/m² once a week, for at least 12 months after it works.'],
  ['Groove sign', 'A furrow along the veins of a raised limb: eosinophilic fasciitis.'],
]);
const C3: CaseFile[] = [
  { id: `case-${SS}-1`, topic: SS, title: 'A bruise that will not fade', setting: 'Pediatric clinic', src: ['ct-share19', 'ct-zulian06', 'ct-jlseye07'], takeaway: 'A firm band with a violet rim in a child is linear morphea: measure the limb, look in the eyes, start methotrexate.', steps: [
    { prompt: 'An 8-year-old girl with light brown skin has a "bruise" on the right shin and knee for 7 months. It is a firm, shiny, pale band 14 cm long with a dusky violet edge.', data: [{ label: 'Knee extension', value: '10° short', flag: 'low' }, { label: 'ANA', value: '1:160', flag: 'high' }], choices: [
      { text: 'Vitiligo', feedback: 'Vitiligo is flat and soft.' },
      { text: 'Linear morphea', correct: true, feedback: 'Yes. Firm, ivory, violet rim, along a limb. The average child waits 18 months for this diagnosis.' },
      { text: 'Old bruise from football; photograph and wait', feedback: 'Bruises go within weeks and do not harden.' }] },
    { prompt: 'What else do you examine or order at this first visit?', choices: [
      { text: 'Leg length and girth, all joints, slit lamp', correct: true, feedback: 'Right. Every child gets one eye screening at diagnosis. MRI of the knee is useful as it is already tight.' },
      { text: 'Echocardiogram and lung function', feedback: 'Organ screens belong to systemic sclerosis. Her fingers and nailfolds are normal.' },
      { text: 'Anti-Scl-70, centromere and RNA polymerase III before anything else', feedback: 'Low yield without Raynaud or finger change.' }] },
    { prompt: 'She weighs 27 kg, height 128 cm: 0.98 m². Which treatment do you start?', choices: [
      { text: 'Tacrolimus ointment twice a day alone, review in 6 months', feedback: 'It cannot reach a band that already holds the knee.' },
      { text: 'Penicillamine', feedback: 'Old, toxic and unproven.' },
      { text: 'Methotrexate 15 mg a week plus a short steroid course', correct: true, feedback: 'Yes. 15 x 0.98 = 14.7 mg, once a week. Prednisone 1 to 2 mg/kg a day for 2 to 3 months or IV pulses as a bridge. Physiotherapy starts too.' }] },
    { prompt: 'After 5 months the edge is no longer violet and the skin is softer. The parents want to stop.', choices: [
      { text: 'Stop now, because the color has gone', feedback: 'Early stopping invites relapse.' },
      { text: 'Continue at least 12 months from here, then taper', correct: true, feedback: 'Right. Many specialists wait for a year of quiet without steroid.' },
      { text: 'Double the dose', feedback: 'It is working. Keep it.' }] }] },
  { id: `case-${SS}-2`, topic: SS, title: 'Rings no longer fit', setting: 'Internal medicine clinic', src: ['ct-ssc13', 'ct-src14', 'ct-sscab23', 'ct-eular23ssc', 'ct-mrss17'], takeaway: 'Raynaud, puffy hands and RNA polymerase III: measure pressure at home, avoid high-dose steroid, ACE inhibitor at the first sign of renal crisis.', steps: [
    { prompt: 'A 45-year-old woman with dark brown skin cannot remove her rings. For 6 months her fingers turn ash-gray in the cold. The hands are puffy, the skin on hands, forearms and upper arms is hard to fold, and the chest shows dark dots on pale skin.', choices: [
      { text: 'Vitiligo with fluid retention', feedback: 'Pinch it: the skin is thick. Dots around follicles on a pale ground are "salt and pepper" change.' },
      { text: 'Diffuse systemic sclerosis', correct: true, feedback: 'Yes. Upper arms are involved, so diffuse. Thick skin past the knuckles scores 9 alone.' },
      { text: 'Generalized morphea', feedback: 'Morphea spares the fingers and has no Raynaud.' }] },
    { prompt: 'The antibody is back.', data: [{ label: 'Anti-RNA polymerase III', value: 'strongly positive', flag: 'high' }, { label: 'Creatinine', value: '0.8 mg/dL' }, { label: 'Blood pressure', value: '128/78 mmHg' }, { label: 'mRSS', value: '24 of 51', flag: 'high' }], choices: [
      { text: 'Home blood pressure daily, cancer screening up to date', correct: true, feedback: 'Right. About a third with this antibody get renal crisis, and cancer clusters near disease onset.' },
      { text: 'Captopril now as prevention', feedback: 'Not advised: preventive use has not helped and may harm.' },
      { text: 'Yearly review, since creatinine is normal', feedback: 'The first years are the danger zone.' }] },
    { prompt: 'Another clinic wants prednisone 40 mg a day for her stiff hands. You say:', choices: [
      { text: 'Fine for a month', feedback: '15 mg a day or more goes with a fourfold odds of renal crisis.' },
      { text: 'Yes, with a proton-pump inhibitor and calcium', feedback: 'That protects stomach and bone, not the kidney.' },
      { text: 'No: use mycophenolate for skin and lung', correct: true, feedback: 'Yes. Methotrexate and rituximab are other choices for skin; tocilizumab in early inflamed disease.' }] },
    { prompt: 'Eight weeks later: headache and 176/104 mmHg at home, twice.', data: [{ label: 'Creatinine', value: '1.9 mg/dL', flag: 'high' }, { label: 'Platelets', value: '104 x10³/µL', flag: 'low' }, { label: 'Smear', value: 'fragments', flag: 'high' }], choices: [
      { text: 'Admit, captopril at once, raise the dose quickly', correct: true, feedback: 'Right. Aim for the highest tolerated dose within 48 hours.' },
      { text: 'Plasma exchange for TTP before any blood pressure drug', feedback: 'Fragments fit renal crisis here. ADAMTS13 may be sent, but the ACE inhibitor comes first.' },
      { text: 'Amlodipine and see her in a week', feedback: 'She could be on dialysis by then.' }] },
    { prompt: 'Day 3: pressure 134/82, creatinine 2.6. The intern wants to stop captopril.', choices: [
      { text: 'Stop it', feedback: 'That is how kidneys are lost.' },
      { text: 'Switch to a diuretic', feedback: 'Volume loss drives renin further.' },
      { text: 'Continue; creatinine often rises before it falls', correct: true, feedback: 'Yes. Even on dialysis, up to a third recover enough to stop within 2 years.' }] }] },
];
/* ───────────── 4. erythema nodosum, sarcoid, granulomas ───────────── */
const GN = 'granulomas-nodosum';
const T4: Topic = {
  id: GN, name: 'Erythema nodosum, sarcoid and granulomas', short: 'EN, granuloma', pillar: 'systemic', hue: 0, icon: 'Activity',
  oneLiner: 'Tender shin lumps that bruise and never open need a throat swab and a chest film. Smooth firm bumps and rings are read by place.',
  bigIdeas: [
    'Erythema nodosum is a reaction, not a disease: find the cause, support the patient.',
    'Both shins, tender, no ulcer, bruise colors, gone in 1 to 2 months. Break one of these rules and you biopsy deep.',
    'In children strep leads; in adults think strep and sarcoidosis. About half have no cause found.',
    'Sarcoid skin can look like anything, but it is smooth and firm. In Black patients it is more common and more often severe.',
    'A ring without scale is granuloma annulare, a ring with scale gets a KOH.',
    'Panniculitis is named by two questions: septa or lobules, vasculitis or not.',
  ],
  tools: ['en-cause', 'panniculitis-lab', 'granuloma-finder'],
  facts: [
    fact('Words you need', ['ct-pandermnet', 'ct-en07', 'ct-sarc22'], '- Panniculitis: inflammation of the fat under the skin. Septal: in the walls between fat lobules. Lobular: in the lobules.\n- Erythema nodosum (EN): the commonest panniculitis, septal, without vasculitis.\n- Miescher radial granuloma: a rosette of macrophages around a slit, the histology clue of EN.\n- Granuloma: a tight ball of macrophages. Naked granuloma: few lymphocytes around it, typical of sarcoidosis. Palisading granuloma: macrophages in a fence around damaged collagen (granuloma annulare, necrobiosis lipoidica, rheumatoid nodule).\n- Lupus pernio: sarcoid plaques on nose, cheeks and ears. It is not lupus.\n- Löfgren syndrome: EN, enlarged hilar nodes, ankle arthritis or periarthritis, often fever.'),
    fact('Erythema nodosum: how it looks and runs', ['ct-en07', 'ct-enkids22', 'ct-enmsd'], 'Tender, warm, ill-defined lumps of 1 to 10 cm on both shins, sometimes thighs and forearms. First bright or violet-brown, then dusky, then yellow-green and brown like a bruise.\n- Each lump: about 2 weeks. New crops: up to 6 weeks. Gone in 1 to 2 months; joint pain can last longer.\n- No ulcer, no scar.\n- Dark skin: color is subtle; heat, tenderness and a deep lump make the diagnosis, and the brown stain lasts longer.\n- Adults: six women to one man, age 20 to 30. Children under 12: girls and boys alike.'),
    fact('Causes in adults', ['ct-en07', 'ct-enmsd'], 'Published shares:\n- none found: up to 55%\n- streptococcal throat infection: 28 to 48%\n- sarcoidosis: 11 to 25%\n- drugs: 3 to 10% (sulfonamides, oral contraceptives, iodides, bromides)\n- pregnancy: 2 to 5%\n- Crohn disease or ulcerative colitis: 1 to 4%\n- other infections: under 1% each.\nThe shares come from different series and do not add up to 100.', { varies: true }),
    fact('Causes in children', ['ct-enkids22'], 'Across eight series with a mean age near 10 years:\n- group A streptococcus 22 to 48%\n- no cause 23 to 55%\n- tuberculosis 4.5 to 20%\n- bowel infection 2.5 to 22%\n- inflammatory bowel disease 2.8 to 25%\n- sarcoidosis 2.5 to 4%.\nRare before age 2. About a third have another attack.', { varies: true }),
    fact('Smallest useful work-up', ['ct-en07', 'ct-enkids22', 'ct-enmsd'], '- Blood count, ESR or CRP.\n- Throat culture or rapid test, plus an ASO titer now and again within 4 weeks: the lumps come 2 to 3 weeks after the throat.\n- Chest film: hilar nodes, tuberculosis.\n- Tuberculin test or interferon-gamma release assay in children and anyone at risk.\n- By story: stool culture, calprotectin, pregnancy test, Coccidioides or Histoplasma tests.\nBiopsy only an untypical case, as a deep wedge.', { varies: true }),
    fact('Treating erythema nodosum', ['ct-en07', 'ct-enkids22', 'ct-enmsd'], 'Treat the cause and stop the drug. Then rest, raised legs, compression, and naproxen or ibuprofen (avoid them in Crohn disease).\n- Stubborn: saturated potassium iodide, 300 to 900 mg a day in three doses for about a month. Works best early. Not in pregnancy or thyroid disease.\n- Prednisone up to 1 mg/kg a day, short, only after infection is excluded.\n- Return visits: colchicine or hydroxychloroquine have been used in adults.'),
    fact('When it is not erythema nodosum', ['ct-nv25', 'ct-pcds', 'ct-pandermnet', 'ct-panped'], '- Calves and ulcers: nodular vasculitis (erythema induratum), lobular with vasculitis. In a Zurich series 76% were women, 59% of those tested had a positive QuantiFERON, half relapsed.\n- Above the inner ankle, venous disease: lipodermatosclerosis.\n- Fever, sore joints, oily leaks: pancreatic panniculitis. Send a lipase.\n- Trauma sites, "cellulitis" that ulcerates and drips oil: alpha-1 antitrypsin deficiency.\n- Dents on face and arms: lupus profundus, see [[cutaneous-lupus]].\n- Net-like pattern or nerve pain: polyarteritis, see [[vasculitis]].\n- Fever, low counts: T-cell lymphoma of the fat.'),
    fact('Fat lumps of babies and small children', ['ct-panped'], '- Subcutaneous fat necrosis: term newborn, first days, firm plaques on back, buttocks, cheeks; check calcium for months. See [[birthmarks]].\n- Cold panniculitis: cheeks and chin, 48 to 72 hours after an ice pop. No treatment.\n- Post-steroid panniculitis: cheeks and arms, 1 to 10 days after a sudden stop of high-dose steroid.\n- Recurrent fever, lumps and wasting of fat from infancy: an inherited interferon or proteasome disease, refer.'),
    fact('Sarcoidosis in the skin', ['ct-sarc22', 'ct-ats20'], 'About 25% of patients with sarcoidosis have skin lesions, often as the first sign. Lifetime risk of sarcoidosis: 2.4% in African Americans, 0.8% in white Americans.\n- Papules around nose, eyes and mouth; plaques; lumps under the skin; bumps in old scars and tattoos.\n- Dark skin: brown to violet, skin-colored or pale patches, sometimes warty or fish-scale like.\n- Under glass pressure: yellow-brown "apple jelly" specks.\n- Lupus pernio: violet, shiny, swollen nose or cheeks, linked with nose and airway disease, eye disease and bone cysts.'),
    fact('Sarcoid: proof and first screen', ['ct-ats20'], 'Biopsy the skin: it is the easiest organ to reach. You need granulomas, no other cause (stains and cultures for mycobacteria and fungi, polarized light), and a fitting picture.\nThen for every patient, symptoms or not: serum calcium, creatinine, alkaline phosphatase, blood count, ECG, eye exam, plus chest film and lung function.\nLöfgren syndrome, lupus pernio and Heerfordt syndrome are typical enough to skip lymph node biopsy.\nSerum ACE does not make or exclude it.', { updated: 'ATS 2020' }),
    fact('Löfgren syndrome', ['ct-lofgren', 'ct-ats20', 'ct-en07'], 'EN (more in women), swelling around both ankles (more in men), enlarged hilar nodes on both sides, fever. Peak age 25 to 40, most in spring.\n- Common in Scandinavia, rare in the US (0.7% of sarcoidosis).\n- Most clear by themselves; 8 to 22% stay ill beyond 2 years. HLA-DRB1*03 marks a good outlook.\n- NSAID, chest film again until the nodes are gone. The good outlook was shown mainly in northern Europeans, so do not promise it to everyone.'),
    fact('Treating sarcoid skin', ['ct-sarc22'], '- A few papules: potent topical steroid, tacrolimus, or triamcinolone injections.\n- Widespread or disfiguring: hydroxychloroquine, methotrexate; prednisone 20 to 40 mg a day for a short time.\n- Lupus pernio: does badly on steroid alone; infliximab did better than steroid in a series of 54 patients, adalimumab is the other choice. Test for tuberculosis first.\nJAK inhibitors are used off label in resistant cases.', { varies: true }),
    fact('Granuloma annulare and necrobiosis lipoidica', ['ct-ga06', 'ct-gaassoc21', 'ct-gatx21', 'ct-nl20'], 'Granuloma annulare: rings of smooth, firm papules on hands and feet, no scale, no itch.\n- Localized in 75%; over half clear within 2 years; about 40% of children relapse. Deep lumps on shin or scalp at age 2 to 5.\n- Diabetes in 21.1% against 13.3% of controls (adjusted OR 1.67); test adults with widespread disease.\n- Treat if wished: potent steroid, triamcinolone 2.5 to 5 mg/mL into the rim; widespread: phototherapy, hydroxychloroquine, methotrexate, tofacitinib (small series).\nNecrobiosis lipoidica: yellow, thin, shiny shin plaques with visible vessels. Diabetes in 11 to 65%. Ulcers are common; carcinoma can arise in old plaques.'),
  ],
  traps: [
    'Skipping the chest film because the throat swab was positive. Two causes can meet.',
    'A shallow 4 mm punch that never reaches the fat.',
    'Steroid for "erythema nodosum" before tuberculosis is excluded.',
    'Six months of antifungal cream on a ring that never had scale.',
    'Calling lupus pernio rosacea on dark skin. Rosacea has pustules and flushing; sarcoid is firm.',
    'A rheumatology work-up for a healthy 4-year-old with one hard shin lump: that is deep granuloma annulare.',
  ],
};
const Q4: Question[] = [
  Q(GN, 1, 2, ['ct-enkids22', 'ct-en07'], 'A 9-year-old boy with brown skin has six sore, warm, violet-brown lumps on both shins. He had a sore throat 2 weeks ago. Which test set fits best?', ['Deep skin biopsy, ANCA and cryoglobulins', 'MRI of both legs', 'Throat test, ASO twice, chest film', 'Stool culture alone', 'No tests, prednisone for a week'], 'Typical erythema nodosum needs no biopsy. Strep causes 22 to 48% of cases in children; the ASO rises late, so it is repeated within 4 weeks, and the chest film looks for tuberculosis and hilar nodes. Prednisone before infection is excluded can unmask tuberculosis.'),
  Q(GN, 2, 1, ['ct-lofgren', 'ct-ats20'], 'A 31-year-old woman with light skin has fever, tender shin lumps and swollen ankles. The chest film shows large hilar nodes on both sides. She breathes well. What next?', ['Bronchoscopy with node biopsy', 'NSAID and a repeat chest film', 'Infliximab', 'Four-drug tuberculosis therapy', 'Skin biopsy down to muscle'], 'Löfgren syndrome is specific enough to skip tissue if she is followed. Most cases settle by themselves; 8 to 22% last beyond 2 years. Tuberculosis nodes are usually on one side, and infliximab is for severe chronic disease.'),
  Q(GN, 3, 4, ['ct-nv25', 'ct-pcds'], 'A 50-year-old woman with dark brown skin has had dusky lumps on both calves for 6 months. Two broke open. Which finding do you expect in a deep biopsy?', ['Septal inflammation, intact vessels', 'Naked granulomas in the upper dermis', 'Ghost fat cells with calcium', 'Interface dermatitis with mucin', 'Lobular inflammation with vasculitis'], 'Calves, ulcers and long duration point to nodular vasculitis, a lobular panniculitis with vasculitis; test for tuberculosis (59% of those tested in Zurich were positive). Septal inflammation without vasculitis is erythema nodosum, which never ulcerates. Ghost cells mean pancreatic disease.'),
  Q(GN, 4, 0, ['ct-ats20', 'ct-sarc22'], 'A 44-year-old man with very dark skin has firm, violet, shiny swelling of the nose tip for a year. Biopsy shows granulomas, stains negative. He has no other complaints. Which tests does he need now?', ['Calcium, ECG, eye exam, lung tests', 'Serum ACE every month', 'None until he has symptoms', 'Patch testing', 'Colonoscopy'], 'Lupus pernio is sarcoidosis, and eye, heart and calcium disease can be silent. The 2020 ATS guideline advises calcium, creatinine, alkaline phosphatase, blood count, ECG and an eye exam at the start, plus chest imaging. ACE neither proves nor excludes sarcoidosis.'),
  Q(GN, 5, 3, ['ct-ga06'], 'A healthy 4-year-old boy with light brown skin has a hard, painless, skin-colored lump over the shin for 2 months. No injury, no joint pain. The film shows normal bone. Best advice?', ['Rheumatoid factor and joint MRI', 'Wide excision', 'Oral prednisone', 'Wait: likely deep granuloma annulare', 'Antibiotics for an abscess'], 'Deep (subcutaneous) granuloma annulare appears at ages 2 to 5 on shins, scalp and hands and goes by itself. It resembles a rheumatoid nodule under the microscope, but the child is well and does not need an arthritis work-up. Ultrasound or a small biopsy is for doubt only.'),
  Q(GN, 6, 2, ['ct-ga06', 'ct-gaassoc21'], 'A 55-year-old woman with brown skin has 20 smooth, beaded rings on trunk and arms. KOH is negative and biopsy shows palisading granulomas. Which test is most useful?', ['Serum protein electrophoresis', 'Bone marrow biopsy', 'HbA1c and lipids', 'Anti-Ro antibodies', 'Stool calprotectin'], 'Granuloma annulare goes with diabetes (21.1% against 13.3%, adjusted OR 1.67) and slightly with high lipids. The same study of 5,137 patients found no link with blood cancers, so a marrow or protein work-up is not needed without other signs.'),
  Q(GN, 7, 1, ['ct-nl20'], 'A 33-year-old man with type 1 diabetes has a shiny, thin, yellow-brown plaque with visible vessels on the shin for 9 years. One edge now has a hard, growing, weeping lump. What do you do?', ['Compression and review in 3 months', 'Biopsy the lump', 'Clobetasol under occlusion', 'Oral terbinafine', 'Improve HbA1c and wait'], 'The plaque is necrobiosis lipoidica. A growing, hard or weeping lump in an old plaque can be squamous cell carcinoma and needs tissue now. Potent steroid suits the active rim, not a tumor, and sugar control does not reliably clear the plaque.'),
];
const F4 = FC(GN, [
  ['Erythema nodosum under the microscope', 'Septal panniculitis without vasculitis, Miescher radial granulomas.'],
  ['Life of one lump, and of the attack', 'About 2 weeks; crops up to 6 weeks, healing in 1 to 2 months.'],
  ['Commonest known cause in children', 'Group A streptococcus, 22 to 48%.'],
  ['Three findings that argue against erythema nodosum', 'Ulcers, calves, one leg only.'],
  ['Löfgren syndrome', 'Erythema nodosum, hilar nodes on both sides, ankle arthritis or periarthritis, often fever.'],
  ['Lupus pernio', 'Violet, shiny sarcoid plaques of nose, cheeks and ears. Not lupus.'],
  ['First screen in every new sarcoidosis', 'Calcium, creatinine, alkaline phosphatase, blood count, ECG, eye exam, chest film, lung function.'],
  ['Ring without scale', 'Granuloma annulare.'],
  ['Yellow, thin shin plaque with vessels', 'Necrobiosis lipoidica: test for diabetes, protect from injury.'],
  ['Lobular panniculitis with vasculitis', 'Nodular vasculitis (erythema induratum): test for tuberculosis.'],
  ['Potassium iodide in erythema nodosum', '300 to 900 mg a day in three doses for about a month.'],
]);
const C4: CaseFile[] = [
  { id: `case-${GN}-1`, topic: GN, title: 'Bruises without a fall', setting: 'Pediatric emergency department', src: ['ct-enkids22', 'ct-en07', 'ct-enmsd'], takeaway: 'Tender bruise-like shin lumps in a teenager with months of loose stools: erythema nodosum, and the bowel is the lead.', steps: [
    { prompt: 'A 14-year-old girl with dark brown skin has painful "bruises" on both shins. The school worries about abuse. The spots are deep, hot, tender lumps of 2 to 4 cm, violet-brown, some already yellow-green.', data: [{ label: 'Temperature', value: '37.9 °C', flag: 'high' }, { label: 'Weight', value: '3rd percentile, was 25th', flag: 'low' }], choices: [
      { text: 'Report abuse at once and stop there', feedback: 'Always think of it, but bruises are not deep, hot lumps in crops on both shins.' },
      { text: 'Erythema nodosum', correct: true, feedback: 'Yes. Lumps of different age side by side, bruise colors, both shins.' },
      { text: 'Cellulitis of both legs', feedback: 'Cellulitis is almost never on both sides, and it spreads as a sheet.' }] },
    { prompt: 'Her weight has dropped. Which question matters most?', choices: [
      { text: 'New shoes?', feedback: 'No.' },
      { text: 'Itch at night at home?', feedback: 'That is for scabies.' },
      { text: 'Loose stools, belly pain, blood, mouth sores?', correct: true, feedback: 'Right. She has had diarrhea for 4 months. Bowel disease was the cause in up to 25% of some child series.' }] },
    { prompt: 'Which tests today?', choices: [
      { text: 'Blood count, CRP, calprotectin, stool culture, throat test and ASO, chest film, tuberculosis test', correct: true, feedback: 'Yes: the basic set plus the one the story asks for.' },
      { text: 'Skin biopsy first', feedback: 'Typical disease needs none.' },
      { text: 'ANCA, cryoglobulins and complement', feedback: 'Vasculitis would give purpura or ulcers.' }] },
    { prompt: 'Results.', data: [{ label: 'Hemoglobin', value: '9.8 g/dL', flag: 'low' }, { label: 'CRP', value: '6.4 mg/dL', flag: 'high' }, { label: 'Calprotectin', value: '1,450 µg/g', flag: 'high' }, { label: 'Chest film', value: 'normal' }], choices: [
      { text: 'Ibuprofen 600 mg three times a day for a month, then review', feedback: 'NSAIDs can flare Crohn disease.' },
      { text: 'Rest, compression, acetaminophen, urgent gastroenterology', correct: true, feedback: 'Right. The lumps follow the bowel and settle when it is treated.' },
      { text: 'Potassium iodide and discharge', feedback: 'It treats the shins and misses the disease.' }] },
    { prompt: 'Her mother asks how long the marks will stay.', choices: [
      { text: 'For life, as scars', feedback: 'Erythema nodosum does not scar.' },
      { text: 'Two or three days', feedback: 'Too short: she would lose trust.' },
      { text: 'Lumps for weeks, brown marks for a few months', correct: true, feedback: 'Yes. New crops can come for up to 6 weeks, and the stain fades more slowly on dark skin.' }] }] },
  { id: `case-${GN}-2`, topic: GN, title: 'Rosacea that will not listen', setting: 'Family medicine clinic', src: ['ct-sarc22', 'ct-ats20'], takeaway: 'Firm violet swelling of the nose without pustules: lupus pernio. Biopsy, then screen eye, heart, calcium and lungs.', steps: [
    { prompt: 'A 46-year-old woman with very dark skin has used metronidazole gel for "rosacea" for 9 months. The nose tip and nostril rims are swollen, violet-brown, shiny and firm. No pustules, no flushing. Her nose is blocked.', choices: [
      { text: 'Add doxycycline for stronger rosacea treatment', feedback: 'No pustules, no flushing, and firm tissue argue against rosacea.' },
      { text: 'Punch biopsy with stains and culture', correct: true, feedback: 'Right. Firm violet plaques of the nose are lupus pernio until shown otherwise.' },
      { text: 'ANA for lupus', feedback: 'The name misleads. This is sarcoidosis, not lupus.' }] },
    { prompt: 'Biopsy: naked granulomas, no organisms. Which finding on history would you act on first?', choices: [
      { text: 'Tiredness', feedback: 'Common, not specific.' },
      { text: 'A brother with asthma', feedback: 'Not relevant.' },
      { text: 'Two blackouts and skipped beats last month', correct: true, feedback: 'Yes. Cardiac sarcoidosis can kill. ECG today, then echo, monitoring and heart MRI or PET.' }] },
    { prompt: 'She has no such symptoms. Baseline screen?', data: [{ label: 'Calcium', value: '11.2 mg/dL', flag: 'high' }, { label: 'Creatinine', value: '1.0 mg/dL' }, { label: 'ECG', value: 'normal' }, { label: 'Chest film', value: 'hilar nodes on both sides', flag: 'high' }], choices: [
      { text: 'Eye exam and lung function too; no vitamin D pills yet', correct: true, feedback: 'Right. Granulomas make active vitamin D. Measure both 25- and 1,25-hydroxyvitamin D before you replace any.' },
      { text: 'Start vitamin D 50,000 units weekly for low 25-hydroxyvitamin D', feedback: 'That can push her calcium higher.' },
      { text: 'Mediastinoscopy to prove it', feedback: 'With lupus pernio and a skin biopsy, node sampling adds nothing.' }] },
    { prompt: 'Treatment of the nose?', choices: [
      { text: 'Laser alone', feedback: 'It treats vessels, not granulomas.' },
      { text: 'Methotrexate, early TNF inhibitor, ENT review', correct: true, feedback: 'Yes. Lupus pernio scars and often resists steroid. Infliximab did better than steroid in a series of 54. Test for tuberculosis first.' },
      { text: 'Prednisone 60 mg a day for a year, nothing else', feedback: 'Harm without lasting control.' }] }] },
];

const NOT_CONFIRMED: string[] = [
  'The October 2025 AAO statement on hydroxychloroquine screening was read in a 2026 summary, not in full. The dose tool counts an eGFR under 60 as kidney disease; the summary names no number.',
  'LAVENDER (anifrolumab) and AMETHYST (litifilimab) results in skin lupus are company toplines of December 2026 without response rates.',
  'Terbinafine as a cause of subacute lupus, and the 2 to 3 months to wait for hydroxychloroquine to work, are general teaching; the review read names only drug classes.',
  'No source read gives a reliable rate of systemic lupus in tumid lupus or lupus profundus.',
  'The appearance of acute, subacute, tumid, profundus and chilblain lupus on dark skin comes from general teaching; only discoid lupus had published figures.',
  'Findings of dermatomyositis on dark skin come from a summary of a 2025 review of 100 published cases.',
  'In the Raynaud tool a first attack after age 40 as a warning sign is general teaching, not a VEDOSS result.',
  'The five-year risks in the Raynaud tool come from specialist clinics where fewer than half of the patients completed follow-up; they overstate the risk in primary care.',
  'The usual ceiling of 25 mg a week for methotrexate in morphea was not found in the SHARE paper.',
  'Salt-and-pepper pigment change in systemic sclerosis, chronic graft-versus-host disease as a mimic, and treatment of adult morphea are general teaching.',
  'The ranking in the erythema nodosum tool starts from published shares; the weight given to each clue is our own teaching choice.',
  'Dapsone and augmentation for alpha-1 antitrypsin panniculitis, metronidazole for skin Crohn disease and JAK inhibitors for sarcoidosis are general teaching without a source read here.',
  'The often quoted figures that necrobiosis lipoidica affects 0.3% of people with diabetes and ulcerates in a third could not be opened at a source and are left out.',
  'The 2021 European Respiratory Society guideline on sarcoidosis treatment could not be opened.',
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3, T4],
  questions: [...Q1, ...Q2, ...Q3, ...Q4],
  flashcards: [...F1, ...F2, ...F3, ...F4],
  cases: [...C1, ...C2, ...C3, ...C4].map(spread),
  notConfirmed: NOT_CONFIRMED,
};
