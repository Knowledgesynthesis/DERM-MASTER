import type { CaseFile, Domain, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-fd.md. */
const SOURCES: Source[] = [
  { id: 'fd-ilds', label: "Nast A and others. The 2016 International League of Dermatological Societies' revised glossary for the description of cutaneous lesions. Br J Dermatol 2016", year: 2016, url: 'https://research.manchester.ac.uk/en/publications/the-2016-international-league-of-dermatological-societies-revised/', note: 'abstract; wording read in DermNet and Bromley 2021' },
  { id: 'fd-bja', label: 'Bromley M and others. Life-threatening skin conditions presenting to critical care. BJA Educ 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8446252/' },
  { id: 'fd-dermnet', label: 'DermNet: Terminology in dermatology', year: 2025, url: 'https://pro.dermnetnz.org/topics/terminology' },
  { id: 'fd-msdlesion', label: 'MSD Manual Professional: Description of skin lesions', year: 2025, url: 'https://www.merckmanuals.com/professional/dermatologic-disorders/approach-to-the-dermatologic-patient/description-of-skin-lesions' },
  { id: 'fd-hist', label: 'StatPearls: Anatomy, skin (integument), epidermis', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK470464/' },
  { id: 'fd-lintzeri', label: 'Lintzeri DA and others. Epidermal thickness in healthy humans: a systematic review and meta-analysis. J Eur Acad Dermatol Venereol 2022', year: 2022, url: 'https://doi.org/10.1111/jdv.18123', note: 'abstract' },
  { id: 'fd-xu', label: 'Xu H and others. Reference values for skin microanatomy: a systematic review and meta-analysis. J Am Acad Dermatol 2017', year: 2017, url: 'https://doi.org/10.1016/j.jaad.2017.06.009', note: 'abstract' },
  { id: 'fd-lipids', label: 'Feingold KR. The role of epidermal lipids in cutaneous permeability barrier homeostasis. J Lipid Res 2007', year: 2007, url: 'https://doi.org/10.1194/jlr.R700013-JLR200', note: 'abstract' },
  { id: 'fd-barrier', label: 'Lefèvre-Utile A and others. Five functional aspects of the epidermal barrier. Int J Mol Sci 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8583944' },
  { id: 'fd-msdps', label: 'MSD Manual Professional: Psoriasis', year: 2025, url: 'https://www.msdmanuals.com/professional/dermatologic-disorders/psoriasis-and-scaling-diseases/psoriasis' },
  { id: 'fd-bnid', label: 'BioNumbers 109215: Turnover time of cells in the entire epidermis', year: 2015, url: 'https://bionumbers.hms.harvard.edu/bionumber.aspx?id=109215', note: 'database entry quoting Rothberg 1961' },
  { id: 'fd-neonate', label: 'Oranges T and others. Skin physiology of the neonate and infant: clinical implications. Adv Wound Care 2015', year: 2015, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4593874' },
  { id: 'fd-aging', label: 'Farage MA and others. Characteristics of the aging skin. Adv Wound Care 2013', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3840548' },
  { id: 'fd-ebreview', label: 'Mariath LM and others. Inherited epidermolysis bullosa: update on the clinical and genetic aspects. An Bras Dermatol 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7563003' },
  { id: 'fd-dej', label: 'Goletz S and others. Structural proteins of the dermal-epidermal junction targeted by autoantibodies in pemphigoid diseases. Exp Dermatol 2017', year: 2017, url: 'https://doi.org/10.1111/exd.13446', note: 'abstract' },
  { id: 'fd-dif18', label: 'Witte M and others. Diagnosis of autoimmune blistering diseases. Front Med 2018', year: 2018, url: 'https://frontiersin.org/journals/medicine/articles/10.3389/fmed.2018.00296/full' },
  { id: 'fd-msdpv', label: 'MSD Manual Professional: Pemphigus vulgaris', year: 2025, url: 'https://msdmanuals.com/professional/dermatologic-disorders/bullous-diseases/pemphigus-vulgaris' },
  { id: 'fd-msdbp', label: 'MSD Manual Professional: Bullous pemphigoid', year: 2025, url: 'https://msdmanuals.com/professional/dermatologic-disorders/bullous-diseases/bullous-pemphigoid' },
  { id: 'fd-dh18', label: 'Reunala T and others. Dermatitis herpetiformis: a common extraintestinal manifestation of coeliac disease. Nutrients 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5986482' },
  { id: 'fd-msddh', label: 'MSD Manual Professional: Dermatitis herpetiformis', year: 2025, url: 'https://msdmanuals.com/professional/dermatologic-disorders/bullous-diseases/dermatitis-herpetiformis' },
  { id: 'fd-sweat', label: 'StatPearls: Anatomy, skin sweat glands', year: 2023, url: 'https://www.statpearls.com/point-of-care/36636' },
  { id: 'fd-pig18', label: 'Del Bino S and others. Clinical and biological characterization of skin pigmentation diversity and its consequences on UV impact. Int J Mol Sci 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6163216' },
  { id: 'fd-melanin', label: 'Brenner M and Hearing VJ. The protective role of melanin against UV damage in human skin. Photochem Photobiol 2008', year: 2008, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2671032/' },
  { id: 'fd-coelho', label: 'Coelho SG and others. Short- and long-term effects of UV radiation on the pigmentation of human skin. J Investig Dermatol Symp Proc 2009', year: 2009, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2799903' },
  { id: 'fd-fitz88', label: 'Fitzpatrick TB. The validity and practicality of sun-reactive skin types I through VI. Arch Dermatol 1988', year: 1988, url: 'https://doi.org/10.1001/archderm.124.6.869', note: 'closed; content read in the Cutis review 2026' },
  { id: 'fd-fst', label: 'Cutis: Limitations of Fitzpatrick skin type as a proxy for skin color and race', year: 2026, url: 'https://cdn.mdedge.com/files/s3fs-public/issues/articles/CT117006176.pdf' },
  { id: 'fd-monk', label: 'Google: Improving skin tone representation (Monk Skin Tone scale), May 2022', year: 2022, url: 'https://blog.google/products/search/monk-skin-tone-scale/?hl=hr' },
  { id: 'fd-fda25', label: 'FDA draft guidance: Pulse oximeters for medical purposes, January 2025', year: 2025, url: 'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/pulse-oximeters-medical-purposes-non-clinical-and-clinical-performance-testing-labeling-and', note: 'draft, not in force' },
  { id: 'fd-books', label: 'Adelekun A and others. Skin color in dermatology textbooks: an updated evaluation and analysis. J Am Acad Dermatol 2021', year: 2021, url: 'https://pubmed.ncbi.nlm.nih.gov/32335181/', note: 'closed letter; range read in STAT News 2020' },
  { id: 'fd-stat', label: 'STAT News: Dermatology faces a reckoning, 21 July 2020', year: 2020, url: 'https://www.statnews.com/2020/07/21/dermatology-faces-reckoning-lack-of-darker-skin-in-textbooks-journals-harms-patients-of-color/' },
  { id: 'fd-adsoc', label: 'Sangha AM. Dermatological conditions in skin of color: managing atopic dermatitis. J Clin Aesthet Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8211323' },
  { id: 'fd-pssoc', label: 'Psoriasis in skin of color: clinical presentation, diagnostic challenges, and therapeutic considerations. An Bras Dermatol', year: 2025, url: 'https://www.scielo.br/j/abd/a/8psSc6s6TD9tv8FRVmJPrQn/?lang=en' },
  { id: 'fd-lyme21', label: 'Ly DP. Black-White differences in the clinical manifestations and timing of initial Lyme disease diagnoses. J Gen Intern Med 2022', year: 2022, url: 'https://link.springer.com/article/10.1007/s11606-021-07129-1' },
  { id: 'fd-lymecdc', label: 'CDC: Lyme disease diagnoses by race and ethnicity among Medicaid and Medicare beneficiaries, 2016 to 2021. Emerg Infect Dis 2025', year: 2025, url: 'https://wwwnc.cdc.gov/eid/article/31/9/24-1653' },
  { id: 'fd-soc23', label: 'American Family Physician: Common dermatologic conditions in skin of color, 2023', year: 2023, url: 'https://www.aafp.org/pubs/afp/issues/2023/0100/dermatologic-conditions-skin-of-color.pdf' },
  { id: 'fd-cyan', label: 'Indiana University: Color awareness, general clinical signs observed in the skin', year: 2023, url: 'https://iu.pressbooks.pub/colorawarenessiudpt/?p=64' },
  { id: 'fd-icterus', label: 'Pan A and others. Pancreatic cancer presenting to the dermatology clinic. Cureus 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10763649' },
  { id: 'fd-nhs', label: 'NHS: Meningitis symptoms and the glass test', year: 2025, url: 'https://www.nhs.uk/conditions/meningitis/symptoms' },
  { id: 'fd-npiap', label: 'NPIAP: Pressure injury staging poster', year: 2016, url: 'https://www.vumc.org/pip/sites/default/files/NPIAP-Staging-Poster.pdf' },
  { id: 'fd-bruise', label: 'National Institute of Justice: Improving bruise detection with alternate light', year: 2020, url: 'https://nij.ojp.gov/topics/articles/improving-bruise-detection-alternate-light' },
  { id: 'fd-pdl', label: 'Pigmentary demarcation lines type B in pregnancy, case report and review. An Bras Dermatol 2013', year: 2013, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3754388' },
  { id: 'fd-melanonychia', label: 'Ezenwa E and others. Dermoscopic features of neoplasms in skin of color: a review. Int J Womens Dermatol 2021', year: 2021, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8072485' },
  { id: 'fd-pih', label: 'StatPearls: Postinflammatory hyperpigmentation', year: 2024, url: 'https://www.statpearls.com/point-of-care/27519' },
  { id: 'fd-aafp1', label: 'Ely JW and Stone MS. The generalized rash: part I. Differential diagnosis. Am Fam Physician 2010', year: 2010, url: 'https://aafp.org/pubs/afp/issues/2010/0315/p726.pdf' },
  { id: 'fd-aafp2', label: 'Ely JW and Stone MS. The generalized rash: part II. Diagnostic approach. Am Fam Physician 2010', year: 2010, url: 'https://aafp.org/pubs/afp/issues/2010/0315/p735.html' },
  { id: 'fd-aapad', label: 'American Academy of Pediatrics: Diagnosis of atopic dermatitis', year: 2024, url: 'https://aap.org/en/patient-care/atopic-dermatitis/diagnosis-of-atopic-dermatitis' },
  { id: 'fd-airborne', label: 'DermNet: Airborne contact dermatitis', year: 2024, url: 'https://pro.dermnetnz.org/topics/airborne-contact-dermatitis' },
  { id: 'fd-exposed', label: 'J Clin Aesthet Dermatol: An important difference between exposed and photodistributed', year: 2017, url: 'https://jcadonline.com/an-important-difference-between-exposed-and-photodistributed-underscores-the-importance-of-identifying-common-reactions/' },
  { id: 'fd-photo', label: 'Cutis: Photodermatoses, clinical presentations, causes, differential diagnoses and treatment', year: 2025, url: 'https://mdedge.com/content/photodermatoses-exploring-clinical-presentations-causative-factors-differential-diagnoses-and-treatment-strategies' },
  { id: 'fd-lupus23', label: 'Stull C and others. Cutaneous involvement in systemic lupus erythematosus: a review for the rheumatologist. J Rheumatol 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10152495' },
  { id: 'fd-hs', label: 'MSD Manual Professional: Hidradenitis suppurativa', year: 2025, url: 'https://www.msdmanuals.com/professional/dermatologic-disorders/acne-and-related-disorders/hidradenitis-suppurativa' },
  { id: 'fd-hfmd', label: 'CDC: Hand, foot and mouth disease, symptoms and complications', year: 2025, url: 'https://www.cdc.gov/hand-foot-mouth/signs-symptoms/index.html' },
  { id: 'fd-em19', label: 'Trayes KP and others. Erythema multiforme: recognition and management. Am Fam Physician 2019', year: 2019, url: 'https://www.aafp.org/pubs/afp/issues/2019/0715/p82.html' },
  { id: 'fd-diaper', label: 'StatPearls: Diaper dermatitis', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK559067/' },
  { id: 'fd-mosaic', label: 'Kromann AB and others. Pigmentary mosaicism: a review of original literature. Orphanet J Rare Dis 2018', year: 2018, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5839061' },
  { id: 'fd-derma', label: 'StatPearls: Anatomy, skin, dermatomes', year: 2023, url: 'https://www.statpearls.com/point-of-care/29335' },
  { id: 'fd-koebner', label: 'StatPearls: Koebner phenomenon', year: 2023, url: 'https://www.ncbi.nlm.nih.gov/books/NBK553108/' },
  { id: 'fd-lund', label: 'University of South Alabama: Lund and Browder chart, children and adults', year: 2020, url: 'https://www.southalabama.edu/colleges/com/departments/surgery/resources/burn-initial/lund-and-browder-pediatric.pdf', note: 'reproduces the 1944 chart' },
  { id: 'fd-nines', label: 'StatPearls: Burn evaluation and management', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK430741/' },
  { id: 'fd-palm', label: 'Agarwal P and Sahu S. Determination of hand and palm area as a ratio of body surface area in Indian population. Indian J Plast Surg 2010', year: 2010, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2938623/' },
  { id: 'fd-kohtech', label: 'Consultant360: Performing in-office KOH prep tests', year: 2010, url: 'https://www.consultant360.com/articles/performing-office-koh-prep-tests', note: 'technique article, secondary' },
  { id: 'fd-koh10', label: 'Levitt JO and others. Sensitivity and specificity of potassium hydroxide smear and fungal culture in tinea pedis: a pooled analysis. Dermatol Res Pract 2010', year: 2010, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2905901' },
  { id: 'fd-walter11', label: 'Walter B and others. Comparison of dermoscopy, skin scraping, and the adhesive tape test for the diagnosis of scabies. Arch Dermatol 2011', year: 2011, url: 'https://doi.org/10.1001/archdermatol.2011.51', note: 'abstract' },
  { id: 'fd-mite23', label: 'Sight the mite: a meta-analysis on the diagnosis of scabies. Cureus 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9976840/' },
  { id: 'fd-tzanck07', label: 'Ozcan A and others. Comparison of the Tzanck test and polymerase chain reaction in herpes simplex and varicella zoster. Int J Dermatol 2007', year: 2007, url: 'https://pubmed.ncbi.nlm.nih.gov/17988338/', note: 'abstract' },
  { id: 'fd-tzanck86', label: 'Solomon AR and others. A comparison of the Tzanck smear and viral isolation in varicella and herpes zoster. Arch Dermatol 1986', year: 1986, url: 'https://pubmed.ncbi.nlm.nih.gov/3006599/', note: 'abstract' },
  { id: 'fd-wood', label: "J Clin Aesthet Dermatol: Revealing the unseen, a review of Wood's lamp in dermatology", year: 2022, url: 'https://jcadonline.com/review-of-woods-lamp-in-dermatology/' },
  { id: 'fd-nik', label: 'Uzun S and Durdu M. The specificity and sensitivity of Nikolskiy sign in the diagnosis of pemphigus. J Am Acad Dermatol 2006', year: 2006, url: 'https://doi.org/10.1016/j.jaad.2005.10.019', note: 'abstract' },
  { id: 'fd-dgraph', label: 'StatPearls: Dermatographism', year: 2023, url: 'https://www.statpearls.com/point-of-care/20387' },
  { id: 'fd-dermo13', label: 'Marghoob AA and others. Dermoscopy for the family physician. Am Fam Physician 2013', year: 2013, url: 'https://www.aafp.org/pubs/afp/issues/2013/1001/p441.html' },
  { id: 'fd-patch', label: 'Cutis: Patch testing 101, part 1: performing the test', year: 2020, url: 'https://www.mdedge.com/content/patch-testing-101-part-1-performing-test' },
  { id: 'fd-bx11', label: 'Pickett H. Shave and punch biopsy for skin lesions. Am Fam Physician 2011', year: 2011, url: 'https://www.aafp.org/pubs/afp/issues/2011/1101/p995.html' },
  { id: 'fd-elston', label: 'Elston DM and others. Skin biopsy: biopsy issues in specific diseases. J Am Acad Dermatol 2016', year: 2016, url: 'https://doi.org/10.1016/j.jaad.2015.06.033', note: 'abstract' },
  { id: 'fd-jcaddif', label: 'J Clin Aesthet Dermatol: Pearls from the scope, direct immunofluorescence', year: 2021, url: 'https://jcadonline.com/pearls-dermatopathologist-direct-immunofluorescence/' },
  { id: 'fd-ucdif', label: 'UC Davis Dermatology: Instructions for sending direct immunofluorescence', year: 2020, url: 'https://health.ucdavis.edu/media-resources/dermatology/documents/pdfs/instructions-for-sending-direct-immunofluorescence.pdf' },
  { id: 'fd-blood', label: 'The Blood Project: Physical exam, bleeding into skin', year: 2023, url: 'https://www.thebloodproject.com/?p=20204' },
];

/* ─────────────────────────── 1. skin structure ─────────────────────────── */
const STRUCTURE: Topic = {
  id: 'skin-structure', name: 'How skin is built', short: 'Structure', pillar: 'basics', hue: 20, icon: 'Layers',
  oneLiner: 'Know the layer and you know the lesion: scale comes from the corneum, blisters from a broken bolt, lumps from the dermis or fat.',
  bigIdeas: [
    'The corneum is the wall. Everything below it exists to build it, feed it or mend it.',
    'A keratinocyte takes about 28 days from birth to shedding. In a psoriasis plaque it takes 3 to 5.',
    'Skin color is the amount, size and packing of melanosomes. The number of melanocytes is about the same in everybody.',
    'Each molecule that anchors the epidermis has a disease on both sides: a gene fault at birth or an antibody later.',
    'Preterm skin has almost no wall: water and heat go out, drugs and germs go in.',
  ],
  tools: ['layer-explorer', 'keratinocyte-clock', 'anchor-lab'],
  facts: [
    { title: 'Three layers and their words', body: '- Epidermis: layered epithelium without vessels, about 0.1 mm thick on average.\n- Dermis: collagen, elastin, vessels, nerves and the roots of the appendages. Papillary part above, reticular part below.\n- Subcutis: fat lobules between fibrous septa.\n- Appendages: hair follicle, sebaceous gland, sweat glands, nail.\n- Rete ridges: downward folds of the epidermis that lock it to the dermis.', src: ['fd-hist', 'fd-xu'] },
    { title: 'Thickness by site', body: 'Living epidermis plus corneum runs from 31 μm on the thinnest genital skin to 597 μm on the sole. Sex and ethnic origin make little difference. Age thins it.\n- Thin skin absorbs more drug: weak steroids for eyelid, face and folds, see [[topical-steroids]].\n- Thick skin needs strong ones, and its blisters stay whole for longer.', src: ['fd-lintzeri', 'fd-xu'] },
    { title: 'The four strata', body: '- Basal layer: one row of dividing cells.\n- Spinous layer: 8 to 10 rows held together by desmosomes.\n- Granular layer: 3 to 5 rows full of profilaggrin granules.\n- Corneum: 20 to 30 rows of dead, flat cells (corneocytes).\n- Stratum lucidum: 2 to 3 clear rows, only in palms and soles.', src: ['fd-hist'] },
    { title: 'Turnover', body: 'About 28 days from the basal layer to shedding, half of it alive and half in the corneum (13 days plus 13 to 14 measured). In psoriasis 3 to 5 days. Consequences:\n- Parakeratosis: nuclei left in the corneum because the cell had no time to lose them. Seen as thick scale.\n- Judge a treatment that slows growth after 4 weeks, not after 4 days.\nTextbooks give 28 to 40 days or more, depending on the method.', src: ['fd-msdps', 'fd-bnid'], varies: true },
    { title: 'The barrier: bricks, mortar, acid', body: '- Bricks: corneocytes, tied by corneodesmosomes until kallikreins cut them and the cell sheds.\n- Mortar: about 50% ceramides, 25% cholesterol and 15% free fatty acids, poured out by lamellar bodies.\n- Water: filaggrin breaks down to small acids that hold water (natural moisturizing factor).\n- Acid: surface pH 4.5 to 5.5 keeps the enzymes and the germs in check. Soap raises it.\nA filaggrin gene fault gives dry skin, deep palm lines and a risk of [[atopic-dermatitis]].', src: ['fd-lipids', 'fd-barrier'] },
    { title: 'Melanocytes and color', body: 'About 1 melanocyte feeds 40 keratinocytes: the epidermal melanin unit. Density is alike in all skin types. What differs is the cargo:\n- Dark skin: large single melanosomes (about 800 nm) that survive up to the surface.\n- Light skin: small ones (about 400 nm) in clusters, broken down to dust.\nDark epidermis lets 7.4% of UVB through, light epidermis 24%.', src: ['fd-pig18', 'fd-coelho', 'fd-melanin'] },
    { title: 'Langerhans and Merkel cells', body: '- Langerhans cell: antigen-presenting dendritic cell of the spinous layer, from the bone marrow. It starts allergic contact dermatitis by carrying the allergen to the lymph node.\n- Merkel cell: touch sensor in the basal layer. Its name is on a rare, aggressive cancer of old, sun-damaged skin: [[rare-skin-cancers]].', src: ['fd-hist'] },
    { title: 'The junction, molecule by molecule', body: 'From inside the cell to the dermis:\n- Keratins 5 and 14: the cable.\n- Plectin and BP230: the hook.\n- Integrin α6β4 and BP180 (type XVII collagen): the bolts through the membrane.\n- Laminin 332: the filament across the lamina lucida.\n- Type VII collagen: the anchoring fibril under the lamina densa.\nThe lower the break, the more it scars.', src: ['fd-dej', 'fd-ebreview'] },
    { title: 'Same molecule, two diseases', body: '- Keratin 5 or 14 gene: epidermolysis bullosa simplex, mostly dominant.\n- BP180: gene, junctional type. Antibody, bullous pemphigoid.\n- Laminin 332: gene, severe junctional type. Antibody, mucous membrane pemphigoid.\n- Type VII collagen: gene, dystrophic type. Antibody, epidermolysis bullosa acquisita.\n- Transglutaminase 3: IgA against it settles in the papillary tips, dermatitis herpetiformis.\nHigher up, desmoglein 3 and 1 are the targets of [[pemphigus]]. See [[pemphigoid]] and [[epidermolysis-bullosa]].', src: ['fd-ebreview', 'fd-dej', 'fd-msdpv', 'fd-dh18'] },
    { title: 'Dermis, vessels and heat', body: 'Type I collagen gives strength, elastin gives recoil. Two flat vessel nets, one under the epidermis and one above the fat, are joined by upright vessels. Opening them loses heat and makes erythema. When the upright vessels show, the skin looks like a net: livedo, see [[systemic-signs]].', src: ['fd-hist'] },
    { title: 'Sweat and oil glands', body: '- Eccrine: all over, densest on the soles. Cholinergic, so anticholinergic drugs stop sweat and cause overheating. At least 500 to 750 mL a day.\n- Apocrine: armpits, groin and perineum, active from puberty, adrenergic. The home sites of [[hidradenitis]].\n- Sebaceous: on hair follicles, largest on face, chest and back. The home sites of [[acne]].', src: ['fd-sweat'] },
    { title: 'Newborn and preterm skin', body: 'The epidermis is mature by about 34 weeks of gestation. Born earlier, the barrier needs 2 to 3 weeks in air to catch up.\n- Water and heat loss rise steeply as gestation falls: humidity and wraps in the first days.\n- Drugs, alcohol, iodine and salicylate pass through: use the least, on the smallest area.\n- Surface pH is 6.3 to 7.5 at birth and falls over weeks, one reason why alkaline soap is a poor choice.\n- Body surface is large for the weight, so every topical dose counts for more.', src: ['fd-neonate'] },
    { title: 'Aging skin', body: '- Epidermis thinner by about 6.4% each decade.\n- Junction flatter by more than a third: skin tears and large blisters after small knocks.\n- Melanocytes fewer by 8 to 20% each decade.\n- Sebum down by up to 60%: dryness and itch.\nBruises on the forearms without trauma come from weak support of the vessels, not from a clotting fault.', src: ['fd-aging'] },
  ],
  traps: [
    'Saying dark skin has more melanocytes. It has bigger, longer-lasting melanosomes from the same number of cells.',
    'Judging a psoriasis or acne treatment after a week. One turnover takes about four.',
    'Bathing a 26-week baby in antiseptic, or using adhesive tape on such skin: the corneum comes off with it.',
    'Treating the eyelid with the steroid that worked on the palm.',
    'Calling every blister under the epidermis pemphigoid. The gene faults, the sun, porphyria and burns split there too.',
  ],
};
const STRUCTURE_Q: Question[] = [
  { id: 'skin-structure-1', topic: 'skin-structure', stem: 'A baby is born at 25 weeks and weighs 700 g. In an incubator without added humidity the sodium rises to 158 mEq/L in 24 hours. Which property of the skin explains this best?', choices: ['Eccrine glands that secrete salt-free sweat', 'A corneum that is only a few cells thick', 'Open dermal vessels that leak plasma', 'A deficit of melanocytes in the basal layer'], answer: 1, why: 'Water passes through a corneum that is not yet built, and free water loss raises the sodium. The epidermis matures at about 34 weeks. Eccrine glands hardly work at this age, and leaking vessels would cause edema, not isolated water loss. Melanocytes do not control water.', src: ['fd-neonate'] },
  { id: 'skin-structure-2', topic: 'skin-structure', stem: 'A teacher asks why one person has very dark and another very light skin. Which statement is correct?', choices: ['Dark skin has about four times as many melanocytes', 'Dark skin makes melanin in the dermis and light skin in the epidermis', 'Light skin has no melanosomes above the basal layer because it makes none', 'Dark skin has larger, single melanosomes that persist toward the surface'], answer: 3, why: 'The number of melanocytes is alike in all skin types. Melanosomes in dark skin are larger, lie singly and survive, while those in light skin are small, clustered and broken down. Both make melanin in the epidermis. Dermal melanin is found in dermal melanocytosis and after inflammation.', src: ['fd-pig18', 'fd-coelho'] },
  { id: 'skin-structure-3', topic: 'skin-structure', stem: 'A newborn has blisters and raw areas at every site of friction. They heal with scars and milia, and nails are missing. The split lies below the lamina densa. Which gene is at fault?', choices: ['COL7A1', 'KRT14', 'LAMB3', 'FLG'], answer: 0, why: 'Type VII collagen forms the anchoring fibrils under the lamina densa. A split there scars and leaves milia: dystrophic epidermolysis bullosa. KRT14 faults split inside the basal cell and do not scar, LAMB3 faults split in the lamina lucida, and FLG causes dry skin without blisters.', src: ['fd-ebreview'] },
  { id: 'skin-structure-4', topic: 'skin-structure', stem: 'A biopsy of a thick, scaly plaque shows nuclei in the corneum. What does this finding tell you about the cells?', choices: ['They are malignant and copy their DNA nonstop', 'They hold a virus in the nucleus', 'They crossed the epidermis too fast to mature', 'They were damaged by scratching'], answer: 2, why: 'Parakeratosis means the cells reached the surface before they could lose the nucleus. In psoriasis the trip takes 3 to 5 days in place of about 28. It is no sign of cancer in itself. Scratching thickens the corneum but the nuclei disappear, and viral change looks different.', src: ['fd-msdps', 'fd-hist'] },
  { id: 'skin-structure-5', topic: 'skin-structure', stem: 'A 79-year-old Black man has tense blisters on the thighs. Antibodies bind BP180. Between which two structures does the roof separate?', choices: ['Corneum and granular layer', 'Spinous cells and basal cells', 'Basal cell and lamina densa', 'Lamina densa and dermal collagen'], answer: 2, why: 'BP180 crosses the membrane of the basal cell and reaches through the lamina lucida, so the whole epidermis lifts off as a firm roof. The first level belongs to pemphigus foliaceus and scalded skin, the second to pemphigus vulgaris. The last is the plane of type VII collagen disease.', src: ['fd-dej', 'fd-msdbp'] },
  { id: 'skin-structure-6', topic: 'skin-structure', stem: 'Which mix best describes the lipid between the corneocytes?', choices: ['Triglycerides and wax esters in equal parts', 'Ceramides about half, then cholesterol and free fatty acids', 'Phospholipids about half, then ceramides', 'Squalene with traces of cholesterol and of ceramide esters'], answer: 1, why: 'The barrier lipid is about 50% ceramides, 25% cholesterol and 15% free fatty acids, which is the logic behind ceramide creams. Triglycerides, wax esters and squalene come from sebum on the surface. Phospholipids are in the lamellar bodies and are changed after release.', src: ['fd-lipids'] },
  { id: 'skin-structure-7', topic: 'skin-structure', stem: 'An 84-year-old woman gets a large skin tear on the shin from the edge of a chair. Which change of aging matters most?', choices: ['A flat junction between epidermis and dermis', 'More sebum at the surface', 'A thicker granular layer that has lost its grip', 'Faster epidermal turnover'], answer: 0, why: 'Rete ridges flatten by more than a third, so shear slides the epidermis off the dermis. Sebum falls with age. The epidermis thins by about 6% a decade, and turnover slows rather than speeds up.', src: ['fd-aging'] },
];
const STRUCTURE_F: Flashcard[] = [
  { id: 'fc-skin-structure-1', topic: 'skin-structure', front: 'Normal epidermal turnover, and in psoriasis', back: 'About 28 days (half alive, half in the corneum). Psoriasis: 3 to 5 days.' },
  { id: 'fc-skin-structure-2', topic: 'skin-structure', front: 'Epidermal melanin unit', back: 'One melanocyte and the roughly 40 keratinocytes it supplies.' },
  { id: 'fc-skin-structure-3', topic: 'skin-structure', front: 'Barrier lipids', back: 'About 50% ceramides, 25% cholesterol, 15% free fatty acids.' },
  { id: 'fc-skin-structure-4', topic: 'skin-structure', front: 'Filaggrin', back: 'Granular-layer protein that packs keratin, then breaks down into the acids that hold water and keep the corneum acid.' },
  { id: 'fc-skin-structure-5', topic: 'skin-structure', front: 'Where does type VII collagen sit, and which diseases hit it?', back: 'Anchoring fibrils below the lamina densa. Gene: dystrophic epidermolysis bullosa. Antibody: epidermolysis bullosa acquisita.' },
  { id: 'fc-skin-structure-6', topic: 'skin-structure', front: 'BP180', back: 'Type XVII collagen, a bolt of the hemidesmosome. Antibody: bullous pemphigoid. Gene (COL17A1): junctional epidermolysis bullosa.' },
  { id: 'fc-skin-structure-7', topic: 'skin-structure', front: 'When is the preterm barrier mature?', back: 'At about 34 weeks of gestation, or 2 to 3 weeks after an earlier birth.' },
  { id: 'fc-skin-structure-8', topic: 'skin-structure', front: 'Eccrine or apocrine: where and which nerve signal?', back: 'Eccrine: everywhere, cholinergic. Apocrine: armpit, groin, perineum, from puberty, adrenergic.' },
  { id: 'fc-skin-structure-9', topic: 'skin-structure', front: 'Parakeratosis', back: 'Nuclei kept in the corneum: cells moved up too fast.' },
];
const STRUCTURE_C: CaseFile[] = [
  { id: 'case-skin-structure-1', topic: 'skin-structure', title: 'The skin that is not finished', setting: 'NICU, a girl born at 26 weeks, 820 g, day 1', takeaway: 'Before 34 weeks the wall is missing. Humidity, few chemicals and no pulling on the skin are treatment.', src: ['fd-neonate'],
    steps: [
      { prompt: 'Her skin is dark pink, shiny and see-through, on a baby whose parents have deep brown skin. The nurse asks whether something is wrong.', choices: [
        { text: 'It fits 26 weeks: thin corneum, little pigment yet', correct: true, feedback: 'Pigment and corneum both build up in the last weeks and after birth.' },
        { text: 'It suggests congenital ichthyosis, so call dermatology', feedback: 'That brings thick plates or a tight shiny film with cracks, not thin clear skin.' },
        { text: 'It means albinism in the baby', feedback: 'You cannot say that at 26 weeks. Pigment comes later.' }] },
      { prompt: 'She lies under a radiant warmer in dry air.', data: [{ label: 'Weight, 12 h', value: '−6%', flag: 'low' }, { label: 'Sodium', value: '151 mEq/L', flag: 'high' }, { label: 'Temperature', value: '36.0 °C (96.8 °F)', flag: 'low' }], choices: [
        { text: 'Give a sodium bolus', feedback: 'Sodium is high because water has left. Salt makes it worse.' },
        { text: 'Move her to a humid incubator and raise free water', correct: true, feedback: 'This stops the loss at its source and replaces what is gone.' },
        { text: 'Coat her with a thick layer of salicylate ointment', feedback: 'Salicylate goes straight through this skin and can poison her.' }] },
      { prompt: 'A line must go in. How do you clean the skin?', choices: [
        { text: 'Wipe widely with 70% alcohol and let it pool under her', feedback: 'Alcohol causes chemical burns here, above all where it pools.' },
        { text: 'Skip it, the skin is sterile on day 1', feedback: 'It is not, and this barrier does not stop germs.' },
        { text: 'Smallest area, neonatal antiseptic, then wipe off the excess', correct: true, feedback: 'Little, brief and removed: less burn and less absorption.' }] },
      { prompt: 'Two weeks later she is stable. The parents ask how long the skin stays like this.', choices: [
        { text: 'It catches up about 2 to 3 weeks after birth', correct: true, feedback: 'Air speeds up the building of the corneum.' },
        { text: 'Until the original due date', feedback: 'Too long. Birth itself triggers the change.' },
        { text: 'It stays thin and leaky through all of childhood', feedback: 'No. The barrier reaches term level within weeks.' }] },
    ] },
  { id: 'case-skin-structure-2', topic: 'skin-structure', title: 'Which bolt is missing?', setting: 'Clinic, a 74-year-old man with deep brown skin and six weeks of blisters', takeaway: 'A tense roof means the whole epidermis lifted. The plane of the split names the molecule.', src: ['fd-dej', 'fd-msdbp', 'fd-jcaddif'],
    steps: [
      { prompt: 'Both thighs and the belly carry 1 to 3 cm blisters, firm to touch, some on darker, itchy, slightly raised skin. What does the firm roof tell you?', choices: [
        { text: 'The split is inside the corneum', feedback: 'Such a roof is paper thin and gone before you see it.' },
        { text: 'The split is under the epidermis', correct: true, feedback: 'All layers are in the roof, so it holds.' },
        { text: 'The fluid is under arterial pressure', feedback: 'Roof thickness decides tension, not pressure.' }] },
      { prompt: 'Rubbing the skin beside a blister does not move the epidermis. What does that add?', choices: [
        { text: 'It proves an infection', feedback: 'It says nothing about infection.' },
        { text: 'It rules out all autoimmune disease', feedback: 'No. It fits the subepidermal kinds.' },
        { text: 'It speaks against pemphigus', correct: true, feedback: 'A negative Nikolsky sign fits pemphigoid, but it misses many cases of pemphigus too.' }] },
      { prompt: 'You take two pieces. Where does the immunofluorescence piece come from, and what does it travel in?', choices: [
        { text: 'Blister center, formalin', feedback: 'The antibody is digested there, and formalin destroys the signal.' },
        { text: 'Normal-looking skin within 1 cm of a blister, Michel medium', correct: true, feedback: 'Deposits are whole there and stay readable for 2 weeks.' },
        { text: 'Healthy skin of the other leg, sent in a dry sterile glass tube', feedback: 'Too far away, and it dries out.' }] },
      { prompt: 'The report shows a line of IgG and C3 at the junction. On salt-split skin the antibody sits in the roof. Which molecule?', choices: [
        { text: 'BP180', correct: true, feedback: 'BP180 and BP230 stay with the roof. This is bullous pemphigoid.' },
        { text: 'Type VII collagen', feedback: 'It would stain the floor: epidermolysis bullosa acquisita.' },
        { text: 'Desmoglein 3', feedback: 'That gives a net between the cells, not a line.' }] },
    ] },
];

/* ─────────────────────────── 2. lesion language ─────────────────────────── */
const LANGUAGE: Topic = {
  id: 'lesion-language', name: 'The language of lesions', short: 'Lesions', pillar: 'basics', hue: 35, icon: 'BookOpenCheck',
  oneLiner: 'Flat or raised, solid or fluid, how big, what on top: four answers give the name, and the name gives the short list.',
  bigIdeas: [
    'The primary lesion is what the disease made. Crusts, scratches and scars are what happened to it later.',
    'Your finger decides more than your eye: flat or raised, soft or firm, rough or smooth.',
    'One cut-off for all pairs: 1 cm in the ILDS glossary, 0.5 cm in older US books. Always write the size.',
    'Scale means the epidermis is ill. A smooth surface means the trouble is in the dermis or below.',
    'No shape proves a disease. A ring, a target or a line narrows the list and tells you what to test.',
  ],
  tools: ['lesion-builder', 'name-that-lesion', 'pattern-gallery'],
  facts: [
    { title: 'Flat lesions', body: '- Macule: flat change of color. You cannot feel it.\n- Patch: a large macule, over 1 cm.\n- Erythema: color from more blood in the vessels. It blanches. Pink to red on light skin, violet, brown or gray on dark skin.\n- Purpura: blood outside the vessels. It does not blanch.', src: ['fd-dermnet', 'fd-msdlesion', 'fd-bja'] },
    { title: 'Raised and solid', body: '- Papule: up to 1 cm.\n- Plaque: over 1 cm, wider than high.\n- Nodule: over 1 cm, with its bulk in the dermis or fat.\n- Wheal: raised by dermal edema, no scale, and each one gone within 24 hours.', src: ['fd-dermnet', 'fd-bja', 'fd-msdlesion'] },
    { title: 'Raised and full of fluid', body: '- Vesicle: clear fluid, up to 1 cm.\n- Bulla: clear fluid, over 1 cm.\n- Pustule: pus. It can be sterile, as in pustular psoriasis or a newborn with pustular melanosis.\n- Abscess: a walled pocket of pus in the dermis or fat, felt as a soft center in a firm rim.', src: ['fd-dermnet', 'fd-bja'] },
    { title: '1 cm or 0.5 cm?', body: 'The ILDS glossary (2016, voted by national societies, 13 basic terms) and the MSD Manual cut papule from plaque or nodule, and vesicle from bulla, at 1 cm. Many US texts and exams cut at 0.5 cm. Both work if you use one value for all pairs. A 7 mm bump is a papule in the first system and a nodule or plaque in the second: write "7 mm".', src: ['fd-ilds', 'fd-bja', 'fd-msdlesion'], varies: true },
    { title: 'Lost skin', body: '- Erosion: part or all of the epidermis is gone. Heals without a scar.\n- Ulcer: epidermis and at least part of the dermis are gone. Heals with a scar.\n- Fissure: a narrow, painful crack, as on heels and at the corners of the mouth.\n- Excoriation: skin scratched off, in lines or points.', src: ['fd-dermnet', 'fd-msdlesion'] },
    { title: 'What lies on top', body: '- Scale: flakes of corneum. Silvery in psoriasis, fine and branny in pityriasis versicolor, greasy in seborrheic dermatitis, a collar with its free edge inward in pityriasis rosea.\n- Crust: dried serum, blood or pus. Honey-colored in impetigo.\n- Hyperkeratosis: horn that does not flake off.\n- Eschar: black dead skin stuck to the floor.', src: ['fd-dermnet', 'fd-msdlesion', 'fd-aafp1'] },
    { title: 'Changed texture', body: '- Lichenification: thick skin with deep lines after months of rubbing.\n- Atrophy: thin skin that wrinkles, or a dent when the dermis or fat is lost.\n- Scar: fibrous repair. Keloid: scar that grows past the wound.\n- Poikiloderma: pigment change, fine vessels and atrophy in one patch.\n- Telangiectasia: fine vessels that stay open.', src: ['fd-msdlesion', 'fd-dermnet'] },
    { title: 'Blood in the skin', body: '- Petechia: pinpoint, up to 2 or 3 mm by source.\n- Ecchymosis: over 1 cm.\n- Palpable purpura: raised, because the vessel wall is inflamed.\nWith fever all of them are urgent: [[fever-purpura]].', src: ['fd-blood', 'fd-msdlesion'], varies: true },
    { title: 'Small special lesions', body: '- Comedo: keratin plug in a follicle, open (dark) or closed (skin-colored). It separates acne from rosacea.\n- Milium: 1 to 2 mm white cyst.\n- Burrow: thin wavy line of a few millimeters, the tunnel of the scabies mite.\n- Cyst: closed sac with a lining, movable, often with a dark punctum.', src: ['fd-dermnet', 'fd-msdlesion'] },
    { title: 'Shape of one lesion, order of many', body: '- Annular: ring. Arcuate: arc. Polycyclic: rings that merged. Serpiginous: snake-like.\n- Nummular or discoid: filled coin.\n- Targetoid: rings inside rings.\n- Linear, dermatomal, Blaschkoid: three kinds of line, see [[distribution]].\n- Grouped or herpetiform: a tight cluster.\n- Reticulate: a net.\n- Satellite: small lesions around a big one, as in Candida.', src: ['fd-dermnet', 'fd-msdlesion', 'fd-aafp2'] },
    { title: 'Typical targets: count to three', body: 'A typical target is round, with a sharp edge and three zones: dusky center, paler raised ring, darker outer ring. It sits first on the limbs, on the outer sides. That suggests erythema multiforme, see [[em-rime]]. Flat, two-zone or blurred spots on the trunk point to [[sjs-ten]]. Urticaria with a dusky center copies both, but moves within a day.', src: ['fd-em19', 'fd-msdlesion'] },
    { title: 'The Koebner response', body: 'New lesions of the patient\'s own disease in a scratch, burn or scar, typically after 10 to 20 days. Seen in psoriasis (11 to 75%), lichen planus and vitiligo. Warts and molluscum that spread along a scratch are seeding of a virus, called pseudo-Koebner.', src: ['fd-koebner', 'fd-aafp2'] },
    { title: 'One sentence, always in this order', body: 'Number and spread, size, shape and edge, color as you see it on this skin, surface, name, site.\n- "Many 2 to 4 cm, round, sharply edged, violet-brown plaques with thick gray scale on both elbows and knees."\n- "A single 8 mm, asymmetrical, irregularly edged, brown and black macule on the left heel."\nThen add time: when, where first, how it moved, what touched it.', src: ['fd-ilds', 'fd-aafp2'] },
  ],
  traps: [
    'Using "maculopapular rash" for everything. Say which: flat, raised or both, and with scale or not.',
    'Describing the crust and missing the blister that came before. Look for the youngest lesion.',
    'Calling a ring without scale tinea, or a coin with scale tinea without scraping it.',
    'Mixing cut-offs: a papule at 0.5 cm and a bulla at 1 cm in the same note.',
    'Taking a target for proof of erythema multiforme. Count zones, feel the edge, look at the limbs and the mouth.',
    'Writing "erythematous" on dark skin with no word for the color you really saw.',
  ],
};
const LANGUAGE_Q: Question[] = [
  { id: 'lesion-language-1', topic: 'lesion-language', stem: 'A 9-year-old has a raised, solid, smooth bump of 8 mm on the knee. How does the ILDS glossary name it?', choices: ['Nodule', 'Plaque', 'Papule', 'Macule'], answer: 2, why: 'Solid, raised and up to 1 cm is a papule. A book that cuts at 0.5 cm would say nodule or plaque, which is why the size belongs in the note. A macule is flat.', src: ['fd-bja', 'fd-ilds'] },
  { id: 'lesion-language-2', topic: 'lesion-language', stem: 'A 30-year-old woman with deep brown skin has raised, soft, skin-colored patches without scale on the trunk. A pen circle drawn yesterday is empty today. Which word fits?', choices: ['Wheals', 'Plaques', 'Targets', 'Nodules'], answer: 0, why: 'Dermal edema that leaves the spot within 24 hours is a wheal. On dark skin the flare may not show, so relief and time decide. Plaques and nodules stay for weeks. Targets stay for days and have zones.', src: ['fd-msdlesion', 'fd-dermnet'] },
  { id: 'lesion-language-3', topic: 'lesion-language', stem: 'Which finding tells you that a sore will heal with a scar?', choices: ['It is larger than 1 cm', 'It is covered by a crust', 'It is painful', 'It reaches the dermis'], answer: 3, why: 'Loss of dermis makes it an ulcer, and dermis repairs with scar. An erosion can be large, crusted and very painful and still heal without a trace, as in scalded skin syndrome.', src: ['fd-msdlesion', 'fd-dermnet'] },
  { id: 'lesion-language-4', topic: 'lesion-language', stem: 'A 24-year-old man with brown skin has a 5 cm ring on the forearm. The edge is raised, firm and smooth. There is no scale. What should you doubt first?', choices: ['Granuloma annulare', 'Tinea corporis', 'Sarcoidosis', 'Early morphea'], answer: 1, why: 'Tinea lives in the corneum, so an untreated ring has scale at its edge. A smooth ring means dermal disease: granuloma annulare first, and sarcoid or morphea as other options.', src: ['fd-aafp1', 'fd-msdlesion'] },
  { id: 'lesion-language-5', topic: 'lesion-language', stem: 'A 16-year-old with psoriasis gets fresh plaques along a cat scratch. When do they typically appear after the injury?', choices: ['Within 1 hour', 'After 10 to 20 days', 'After 3 to 6 months', 'After about 1 year'], answer: 1, why: 'The Koebner response usually takes 10 to 20 days. A line within minutes is dermographism, which is urticaria. Months fit a keloid or a seeded wart better.', src: ['fd-koebner'] },
  { id: 'lesion-language-6', topic: 'lesion-language', stem: 'Thick leathery skin with deep, crossing lines covers both ankles of a 40-year-old Black woman. What does this change mean?', choices: ['Months of rubbing', 'Loss of dermal collagen', 'Fluid between keratinocytes', 'A fast-growing tumor'], answer: 0, why: 'Lichenification is the answer of skin to chronic rubbing. It is common and early in dark skin with eczema. Loss of collagen makes thin skin, and fluid between cells makes vesicles and weeping.', src: ['fd-dermnet', 'fd-adsoc'] },
  { id: 'lesion-language-7', topic: 'lesion-language', stem: 'Round lesions on the hands and forearms of a 12-year-old have a dusky center, a pale raised ring and a darker outer ring. What do you call them and what do they suggest?', choices: ['Annular lesions, tinea corporis', 'Nummular lesions, eczema', 'Flat atypical targets, toxic epidermal necrolysis', 'Typical targets, erythema multiforme'], answer: 3, why: 'Three zones with relief on the limbs are typical targets and suggest erythema multiforme. An annular lesion has one ring and a normal center. Flat atypical targets have two blurred zones, start on the trunk and warn of necrolysis.', src: ['fd-em19'] },
];
const LANGUAGE_F: Flashcard[] = [
  { id: 'fc-lesion-language-1', topic: 'lesion-language', front: 'Macule or patch?', back: 'Both flat color changes. Macule up to 1 cm, patch over 1 cm.' },
  { id: 'fc-lesion-language-2', topic: 'lesion-language', front: 'Papule, plaque, nodule', back: 'Papule: solid, up to 1 cm. Plaque: over 1 cm, wider than high. Nodule: over 1 cm, deep. (0.5 cm in older US texts.)' },
  { id: 'fc-lesion-language-3', topic: 'lesion-language', front: 'Erosion or ulcer?', back: 'Erosion: epidermis only, no scar. Ulcer: into the dermis, scar.' },
  { id: 'fc-lesion-language-4', topic: 'lesion-language', front: 'Wheal', back: 'Dermal edema without scale. Each one leaves its spot within 24 hours.' },
  { id: 'fc-lesion-language-5', topic: 'lesion-language', front: 'Scale or crust?', back: 'Scale: flakes of corneum. Crust: dried serum, blood or pus.' },
  { id: 'fc-lesion-language-6', topic: 'lesion-language', front: 'Lichenification', back: 'Thick skin with deep lines from long rubbing or scratching.' },
  { id: 'fc-lesion-language-7', topic: 'lesion-language', front: 'Typical target', back: 'Three zones: dusky center, pale raised ring, dark outer ring. Sharp edge, limbs first.' },
  { id: 'fc-lesion-language-8', topic: 'lesion-language', front: 'Koebner response', back: 'The patient\'s own disease in injured skin after 10 to 20 days: psoriasis, lichen planus, vitiligo.' },
  { id: 'fc-lesion-language-9', topic: 'lesion-language', front: 'Order of the one-sentence description', back: 'Number and spread, size, shape and edge, color, surface, name, site.' },
  { id: 'fc-lesion-language-10', topic: 'lesion-language', front: 'Polycyclic', back: 'Several rings that merged: a scalloped outline. Urticaria, tinea, subacute lupus.' },
];
const LANGUAGE_C: CaseFile[] = [
  { id: 'case-lesion-language-1', topic: 'lesion-language', title: 'The phone call to dermatology', setting: 'Pediatric clinic, a 6-year-old boy with medium brown skin', takeaway: 'Name, size, edge, surface and site in one sentence get the right answer over the phone.', src: ['fd-dermnet', 'fd-kohtech', 'fd-aafp1'],
    steps: [
      { prompt: 'On the left cheek is one lesion, 3 cm wide. Edge raised and violet-brown with fine white flakes, center flat and a little darker than his skin. Which word fits its shape?', choices: [
        { text: 'Nummular', feedback: 'A coin is filled. This center is flat.' },
        { text: 'Annular', correct: true, feedback: 'A ring with an active edge.' },
        { text: 'Targetoid', feedback: 'That needs rings inside rings.' }] },
      { prompt: 'What does the scale at the edge tell you?', choices: [
        { text: 'The epidermis is involved, so scrape it', correct: true, feedback: 'Scale is corneum, and corneum can be examined in two minutes.' },
        { text: 'The dermis is inflamed, so biopsy it', feedback: 'Dermal rings are smooth. Biopsy is not the first test here.' },
        { text: 'It is infected with bacteria, so swab it and wait', feedback: 'Bacteria give crust and pus, not dry flakes in a ring.' }] },
      { prompt: 'Where do you scrape?', choices: [
        { text: 'The dark flat center', feedback: 'The fungus has left. The dark color is pigment.' },
        { text: 'The outer cheek, 5 cm away', feedback: 'Normal skin grows no answer.' },
        { text: 'The flaky raised edge', correct: true, feedback: 'That is where the fungus feeds.' }] },
      { prompt: 'KOH shows branching threads that cross the cell borders. Which sentence do you give the dermatologist?', choices: [
        { text: '"Erythematous maculopapular rash on the face, KOH positive"', feedback: 'It fits a hundred rashes.' },
        { text: '"Single 3 cm annular plaque, scaly violet-brown edge, left cheek, KOH positive"', correct: true, feedback: 'Tinea faciei in twelve words.' },
        { text: '"Pathognomonic ringworm, large, on the cheek of a boy, with some discoloration"', feedback: 'No shape is proof, and the size is missing.' }] },
      { prompt: 'His mother asks whether the dark center means that treatment has failed when it is still there in 3 weeks.', choices: [
        { text: 'No. Pigment stays for months after the scale has gone', correct: true, feedback: 'Judge the edge: flat and without scale means cured.' },
        { text: 'Yes. Change to an oral drug', feedback: 'Color is not activity.' },
        { text: 'Yes. Add a strong steroid until the color is even again', feedback: 'That would feed the fungus and thin the skin.' }] },
    ] },
  { id: 'case-lesion-language-2', topic: 'lesion-language', title: 'Same patient, two words', setting: 'Emergency department, a 34-year-old woman with light skin and a painful rash', takeaway: 'Find the youngest lesion, then feel it. Flat, dusky and sore is a different disease from raised and itchy.', src: ['fd-em19', 'fd-msdlesion', 'fd-dermnet'],
    steps: [
      { prompt: 'The nurse writes "hives". You see dusky spots of 1 to 2 cm on the chest, many with a darker middle. What do you do first?', choices: [
        { text: 'Order an antihistamine', feedback: 'You have not checked the word yet.' },
        { text: 'Run a finger over the spots', correct: true, feedback: 'They are flat. Hives are raised.' },
        { text: 'Take a photograph and wait a day', feedback: 'A photograph is useful, waiting is not.' }] },
      { prompt: 'The spots are flat, sore, have two zones and do not move. What do you call them?', data: [{ label: 'Temperature', value: '39.1 °C (102.4 °F)', flag: 'high' }], choices: [
        { text: 'Wheals', feedback: 'Wheals are raised, itch and move.' },
        { text: 'Typical targets', feedback: 'They need three zones and a raised ring.' },
        { text: 'Flat atypical targets', correct: true, feedback: 'Two zones, flat, on the trunk.' }] },
      { prompt: 'In the right armpit a sheet of epidermis has slid off, leaving a moist raw base. Which word?', choices: [
        { text: 'Ulcer', feedback: 'The dermis is still there.' },
        { text: 'Erosion', correct: true, feedback: 'Epidermis is lost, the dermis is bare.' },
        { text: 'Excoriation', feedback: 'Nobody scratched it off.' }] },
      { prompt: 'She started a new anticonvulsant 16 days ago. Your sentence now changes the plan. What next?', choices: [
        { text: 'Stop the drug now and call for burn or intensive care', correct: true, feedback: 'Fever, flat atypical targets and skin that detaches: Stevens-Johnson syndrome or toxic epidermal necrolysis.' },
        { text: 'Halve the dose and see her tomorrow', feedback: 'Each further day on the drug costs skin.' },
        { text: 'Give oral aciclovir for herpes and send her home with it', feedback: 'That is for herpes-linked erythema multiforme.' }] },
    ] },
];

/* ─────────────────────────── 3. skin tones ─────────────────────────── */
const TONES_T: Topic = {
  id: 'skin-tones', name: 'Reading skin of every color', short: 'Skin tones', pillar: 'basics', hue: 28, icon: 'Sun',
  oneLiner: 'Color is the sign that changes most between people. Edge, scale, swelling, warmth and distribution do not change.',
  bigIdeas: [
    'Erythema is more blood in the skin, not the color red. On dark skin it reads violet, brown, gray or simply darker.',
    'Look where there is little pigment: inner eyelids, whites of the eyes, mouth, palms, soles, nail beds.',
    'Your fingers are colorblind in the best sense: warmth, swelling, roughness and firmness work on every tone.',
    'Pigment outlasts the disease. A dark or pale mark says where the disease was, not that it is active.',
    'Phototype tells how a person burns and tans. It is not a color chart and not a race.',
  ],
  tools: ['tone-lab', 'blanch-test', 'normal-or-not'],
  facts: [
    { title: 'Skin tone, phototype, race: three things', body: '- Skin tone: the color you see, constitutive (covered skin) or tanned.\n- Fitzpatrick phototype I to VI: how the skin burns and tans after sun. It was made in the 1970s to choose the first light dose for PUVA, and the first version covered light skin only.\n- Race and ethnicity: social groups with every tone inside.\nUse the phototype for sun and light dosing. For color, describe the color.', src: ['fd-fst', 'fd-fitz88'] },
    { title: 'Scales for color', body: '- Monk Skin Tone scale: 10 shades, published with Google in May 2022, for cameras and software.\n- Individual typology angle: a number from a colorimeter.\nFDA\'s draft guidance of January 2025 asks makers of pulse oximeters to test across Monk groups 1 to 4, 5 to 7 and 8 to 10. It was still a draft when last checked in December 2026.', src: ['fd-monk', 'fd-fda25'], updated: 'Draft 2025' },
    { title: 'Why erythema hides', body: 'Blood lies below the melanin. In light skin most light gets down to the blood and returns pink. In dark skin melanin takes much of it on the way in and out: black epidermis lets through 7.4% of UVB and 17.5% of UVA, white epidermis 24% and 55%. The same dilated vessels then look violet, brown or gray, and mild erythema does not show at all.', src: ['fd-melanin', 'fd-adsoc'] },
    { title: 'The five colors of alarm on dark skin', body: '- Cyanosis: gray, not blue. Look at the lips, gums and inside of the cheek.\n- Pallor: ashen gray, or yellowish in brown skin. Look at palms, soles and inner eyelids.\n- Jaundice: whites of the eyes, palate, under the tongue. A yellow tint only at the corners of the eyes can be normal in older people.\n- Erythema: darker, violet or none. Feel for heat.\n- Purpura and bruises: dark purple to black. Look in the mouth, on palms and soles.', src: ['fd-cyan', 'fd-icterus', 'fd-nhs'] },
    { title: 'How to examine', body: '- Daylight or bright white light, then a light from the side for relief.\n- Moisten or oil dry skin: gray scale hides the color.\n- Compare with the same place on the other side.\n- Back of the hand for warmth, fingertips for edge, firmness and roughness.\n- Ask the patient: "Is this your usual color? What has changed?" and look at their own photos.\n- Write the color you saw, not "erythematous".', src: ['fd-icterus', 'fd-npiap', 'fd-msdlesion'] },
    { title: 'Patterns that dark skin favors', body: '- Papules and follicular papules in eczema, pityriasis rosea and drug rashes.\n- Early, marked lichenification.\n- Eczema on the outer side of the limbs, not only in the folds.\n- Psoriasis that is violet or dark brown with gray scale, thicker and wider.\n- Keloids, see [[benign-growths]].\n- Pale scaly arcs in seborrheic dermatitis of the face.', src: ['fd-adsoc', 'fd-pssoc'] },
    { title: 'Where people get hurt: Lyme disease', body: 'In Medicare in 2016, 34% of 167 Black and 9% of 6,171 White patients had neurologic disease at the first diagnosis of Lyme disease, and disseminated disease was 20.7 percentage points more common (95% CI 12.2 to 29.2). Among children on Medicaid, 2016 to 2021, 39.1% of Black children had disseminated disease, 2.35 times the share in White children (95% CI 2.15 to 2.56). The rash was missed.', src: ['fd-lyme21', 'fd-lymecdc'], updated: 'Updated 2025' },
    { title: 'Where people get hurt: pressure injury, cellulitis, Kawasaki', body: '- Pressure injury stage 1 is non-blanchable erythema that may look different on dark skin. Change in feeling, warmth or firmness can come first.\n- Cellulitis: map warmth and swelling, not color.\n- Kawasaki disease and scarlet fever: use lips, tongue, eyes, swollen hands and the feel of sandpaper.\n- Severity scores for eczema and psoriasis count redness and read too low.', src: ['fd-npiap', 'fd-adsoc'] },
    { title: 'Pigment after inflammation', body: 'Dark marks follow acne in 47 to 65% of patients with skin of color.\n- Pigment in the epidermis: tan to dark brown, usually better in 6 to 12 months.\n- Pigment dropped into the dermis: blue-gray, slow, may stay for good.\n- Pale marks: melanin not passed on, back within months.\nTreat the inflammation early and keep light off: [[dark-spots]].', src: ['fd-soc23', 'fd-pih'] },
    { title: 'Normal variants to know by name', body: '- Futcher (Voigt) lines: sharp borders between darker outer and lighter inner skin of the limbs. Eight types. Type B on the back of the legs appears in 14% of Black women during pregnancy.\n- Longitudinal melanonychia: thin even brown nail bands, several nails, in almost all Black people by age 50.\n- Gum pigment, dark palm creases, freckles on the soles.\n- Dermal melanocytosis of the newborn, see [[birthmarks]].', src: ['fd-pdl', 'fd-melanonychia'] },
    { title: 'Cancer in dark skin', body: 'Rare, but late: melanoma was already advanced in 16% of patients with skin of color against 5% of White patients, and 5-year survival was 66.2% against 90.1%. Look at soles, palms, nails and mucosa. Squamous cell carcinoma grows in scars, old ulcers and chronic discoid lupus. See [[melanoma]].', src: ['fd-soc23'] },
    { title: 'The pictures were part of the problem', body: 'Across the main dermatology textbooks 4 to 18% of photographs showed dark skin (published 2020 to 2021). What you never saw you will not recognize. Learn each rash on at least one light and one dark skin.', src: ['fd-books', 'fd-stat'] },
    { title: 'Bruises and light', body: 'Violet light of 415 or 450 nm with a yellow filter made examiners 5 times as likely to find a bruise as white light, on every skin tone. A positive area is not proof of a bruise: creams, stains and pigment also absorb.', src: ['fd-bruise'] },
  ],
  traps: [
    'Writing "no erythema" on dark skin when you mean "none visible". Feel, compare, then write.',
    'Taking dark marks for active disease and going on with steroids for months.',
    'Trusting a pulse oximeter of 92 to 94% on dark skin in a patient who looks ill. Get a blood gas.',
    'Calling every dark nail band normal. One nail, wide, changing or with pigment on the fold needs a biopsy.',
    'Using "phototype VI" as a word for Black. A person with brown skin can burn.',
    'Missing jaundice because the skin is dark. Check the sclera and the palate in daylight.',
  ],
};
const TONES_Q: Question[] = [
  { id: 'skin-tones-1', topic: 'skin-tones', stem: 'A 52-year-old man with very dark skin has a swollen, painful left lower leg. The skin looks slightly darker than on the right. Which finding supports cellulitis most?', choices: ['Darker, slightly rough skin over both shins', 'Dry gray scale on the leg', 'Warmth and tense swelling on one side', 'Loss of hair over the shin'], answer: 2, why: 'Heat, swelling and tenderness on one side do not depend on pigment. Darker skin on both shins fits stasis or old pigment change. Dry scale and hair loss tell about dryness and blood flow, not about acute infection.', src: ['fd-npiap', 'fd-msdlesion'] },
  { id: 'skin-tones-2', topic: 'skin-tones', stem: 'What does Fitzpatrick phototype IV describe?', choices: ['Skin that burns little and tans well', 'A medium brown skin color', 'People whose family comes from southern Europe', 'A melanin index of 4'], answer: 0, why: 'The phototype is a report of burning and tanning, made to choose light doses. It is widely misused for color and race, which are different things. A melanin index comes from an instrument.', src: ['fd-fst', 'fd-fitz88'] },
  { id: 'skin-tones-3', topic: 'skin-tones', stem: 'A 10-year-old Black girl in Connecticut has a painless oval darker area of 8 cm behind the knee in July. It has grown for 5 days and has no scale. She feels well. What is the best step?', choices: ['Wait for a red ring before treating', 'Treat as erythema migrans now', 'Treat as tinea with a topical azole', 'Send serology and treat only if positive'], answer: 1, why: 'A flat, growing area over 5 cm in Lyme season is erythema migrans, whatever its color, and it is a clinical diagnosis. Serology is often negative this early. Waiting is why disseminated disease is 2.35 times as common in Black children. Tinea would have scale.', src: ['fd-lymecdc', 'fd-lyme21'] },
  { id: 'skin-tones-4', topic: 'skin-tones', stem: 'A 4-month-old boy with dark brown skin is breathing fast. Where do you look for cyanosis?', choices: ['Nail fold skin', 'Abdomen', 'Soles, since they carry no pigment', 'Gums and inside of the cheeks'], answer: 3, why: 'Mucosa has the least pigment, and cyanosis there is gray to blue-gray. The abdomen hides it. Cold soles can be blue in a healthy infant, so they mislead. Measure saturation and, when it does not fit the child, a blood gas.', src: ['fd-cyan'] },
  { id: 'skin-tones-5', topic: 'skin-tones', stem: 'A 44-year-old Black woman has thin, even, light brown bands on six fingernails for more than ten years. What do you do?', choices: ['Explain that this is a normal variant', 'Biopsy the widest band', 'Treat as a fungal nail infection', 'Test for adrenal insufficiency this week'], answer: 0, why: 'Several nails, thin, even and stable is the pattern almost all Black people develop by 50. Biopsy is for one new, wide or changing band or pigment on the fold. Adrenal insufficiency brings new pigment elsewhere and symptoms.', src: ['fd-melanonychia'] },
  { id: 'skin-tones-6', topic: 'skin-tones', stem: 'A 17-year-old with brown skin still has flat dark brown spots 3 months after her acne was cleared. There are no papules. What do you tell her?', choices: ['The acne is still active under the skin and needs three more months', 'The spots are scars and stay for life', 'They usually fade over 6 to 12 months, faster with sun protection', 'A stronger antibiotic will clear them'], answer: 2, why: 'Brown, flat marks are pigment in the epidermis and usually fade in 6 to 12 months. Light keeps them dark. Blue-gray ones lie in the dermis and last longer. Antibiotics do nothing for pigment, and a scar has a change of texture.', src: ['fd-pih', 'fd-soc23'] },
  { id: 'skin-tones-7', topic: 'skin-tones', stem: 'A nurse checks the sacrum of a bed-bound man with dark skin. The color looks normal, but one area is firmer and warmer than the skin around it and hurts. How should this be handled?', choices: ['As normal, since there is no redness', 'As an early pressure injury', 'As a fungal infection', 'As an allergy to the sheet'], answer: 1, why: 'Changes in feeling, temperature or firmness can come before a visible change, and non-blanchable erythema may look different on dark skin. Taking the weight off now prevents the ulcer. Waiting for redness means waiting for the wound.', src: ['fd-npiap'] },
];
const TONES_F: Flashcard[] = [
  { id: 'fc-skin-tones-1', topic: 'skin-tones', front: 'What does the Fitzpatrick phototype measure?', back: 'How skin burns and tans after sun. Not color, not race.' },
  { id: 'fc-skin-tones-2', topic: 'skin-tones', front: 'Erythema on dark skin', back: 'Violet, dark brown, gray or no color change. Look for warmth, swelling and a change of texture.' },
  { id: 'fc-skin-tones-3', topic: 'skin-tones', front: 'Cyanosis on dark skin', back: 'Gray in the gums, lips and inside of the cheek.' },
  { id: 'fc-skin-tones-4', topic: 'skin-tones', front: 'Where to look for non-blanching spots on dark skin', back: 'Palms, soles, inside of the mouth, whites of the eyes, inner eyelids.' },
  { id: 'fc-skin-tones-5', topic: 'skin-tones', front: 'Futcher (Voigt) lines', back: 'Normal sharp borders between darker outer and lighter inner skin of the limbs.' },
  { id: 'fc-skin-tones-6', topic: 'skin-tones', front: 'When is a dark nail band worrying?', back: 'One nail, new, wide, uneven or changing, or pigment on the nail fold.' },
  { id: 'fc-skin-tones-7', topic: 'skin-tones', front: 'Dark marks after inflammation: how long?', back: 'Epidermal (brown): usually better in 6 to 12 months. Dermal (blue-gray): slow, may be permanent.' },
  { id: 'fc-skin-tones-8', topic: 'skin-tones', front: 'Psoriasis on dark skin', back: 'Violet, dark brown or gray plaques with gray scale. Often thicker, over a larger area.' },
  { id: 'fc-skin-tones-9', topic: 'skin-tones', front: 'Lyme disease: neurologic disease at first diagnosis, Black and White patients on Medicare', back: '34% and 9%: the rash is missed on dark skin.' },
];
const TONES_C: CaseFile[] = [
  { id: 'case-skin-tones-1', topic: 'skin-tones', title: 'Nothing to see on the chest', setting: 'Pediatric emergency department, a 3-year-old Black girl with fever for 5 days', takeaway: 'When color hides, use the signs that do not need it: lips, tongue, eyes, hands, texture, and a parent who knows her color.', src: ['fd-nhs', 'fd-msdlesion', 'fd-aafp1'],
    steps: [
      { prompt: 'The triage note says "no rash". Her mother says: "Her skin is different, it feels like sand and she is darker in the diaper area."', data: [{ label: 'Temperature', value: '39.6 °C (103.3 °F)', flag: 'high' }, { label: 'Heart rate', value: '158/min', flag: 'high' }], choices: [
        { text: 'Rely on the triage note', feedback: 'The mother has seen this skin every day for 3 years.' },
        { text: 'Undress her and look with side light and fingertips', correct: true, feedback: 'You feel fine papules on the trunk, and the groin is darker and peeling.' },
        { text: 'Ask the mother to send a photograph of it in 24 hours', feedback: 'She is in front of you now.' }] },
      { prompt: 'Which other sites give the most with the least pigment?', choices: [
        { text: 'Lips, tongue, eyes, palms and soles', correct: true, feedback: 'Lips are cracked and bright, the tongue is bumpy, both eyes are pink without pus, the hands are puffy.' },
        { text: 'Knees and elbows', feedback: 'More pigment there, and no information for this question.' },
        { text: 'The scalp', feedback: 'Little to learn there today.' }] },
      { prompt: 'Before you follow one diagnosis, what must be excluded in any feverish child with a rash?', choices: [
        { text: 'Scabies', feedback: 'It does not cause fever.' },
        { text: 'Contact dermatitis', feedback: 'It does not explain 5 days of fever.' },
        { text: 'Spots that do not blanch', correct: true, feedback: 'Press a glass on palms, soles and any dark spot, and look inside the eyelids. None here.' }] },
      { prompt: 'Five days of fever, lips and tongue, eyes, hands, rash with groin accent. What now?', choices: [
        { text: 'Send home as a viral rash', feedback: 'Five signs with 5 days of fever is not that.' },
        { text: 'Work up and treat as Kawasaki disease', correct: true, feedback: 'Echocardiogram, blood tests and immune globulin within 10 days of onset. See the Kawasaki topic.' },
        { text: 'Start a topical steroid for the groin', feedback: 'It treats a sign, not the arteries.' }] },
    ] },
  { id: 'case-skin-tones-2', topic: 'skin-tones', title: 'The psoriasis score that was too low', setting: 'Clinic, a 38-year-old man with very dark skin', takeaway: 'Score the area, the thickness, the scale and the burden. Do not let a missing red color decide the treatment.', src: ['fd-pssoc', 'fd-pih', 'fd-adsoc'],
    steps: [
      { prompt: 'Dark brown to violet plaques with gray scale cover elbows, knees, lower back and scalp. A previous note reads "mild, no erythema". What do you make of that?', choices: [
        { text: 'It is correct, so continue emollients', feedback: 'Redness was counted, area was not.' },
        { text: 'Erythema is there but reads as violet to brown', correct: true, feedback: 'Thickness, scale and area show the true activity.' },
        { text: 'It cannot be psoriasis, since that is always red', feedback: 'It can. Edge, scale and sites are typical.' }] },
      { prompt: 'You count the area with his own hand.', data: [{ label: 'Hands needed', value: '14', flag: 'high' }], choices: [
        { text: 'About 14% of body surface', correct: true, feedback: 'One hand with fingers is about 1%.' },
        { text: 'About 7% of body surface', feedback: 'That would be right for 14 palms without fingers.' },
        { text: 'About 28% of body surface', feedback: 'Twice too much.' }] },
      { prompt: 'Which diseases can look like this on dark skin and deserve a thought?', choices: [
        { text: 'Rosacea, melasma, vitiligo, perioral dermatitis, freckles', feedback: 'None of them makes thick scaly plaques.' },
        { text: 'Acne, folliculitis, scabies', feedback: 'Different primary lesions.' },
        { text: 'Discoid lupus, sarcoidosis, mycosis fungoides, syphilis', correct: true, feedback: 'If the scale is odd, the sites are odd or treatment fails: biopsy and serology.' }] },
      { prompt: 'After 3 months of treatment the plaques are flat and smooth. Dark patches remain and he feels nothing has helped.', choices: [
        { text: 'Explain that this is pigment, and step the treatment down', correct: true, feedback: 'Flat and without scale means the disease is quiet. Pigment fades over months.' },
        { text: 'Double the dose, because the color is still there', feedback: 'You would treat a memory.' },
        { text: 'Bleach the patches with a strong steroid under plastic film', feedback: 'It thins the skin and does not remove dermal pigment.' }] },
    ] },
];

/* ─────────────────────────── 4. distribution ─────────────────────────── */
const DIST: Topic = {
  id: 'distribution', name: 'Where on the body', short: 'Sites', pillar: 'basics', hue: 15, icon: 'ScanSearch',
  oneLiner: 'The map narrows the list before you name the lesion: folds, outer sides, light, contact, nerve, clone.',
  bigIdeas: [
    'Undress the patient. The site you did not see is the one that makes the diagnosis: scalp, nails, mouth, folds, soles.',
    'Both sides alike means inside: immune, drug, virus. One side means outside: contact, infection, nerve.',
    'Spared skin is a sign. Clean eyelids speak for light, clean folds for a diaper irritant.',
    'The same disease moves with age. Eczema starts on the cheeks and ends in the folds and on the hands.',
    'Count area with the patient\'s hand. One hand with fingers is about 1%.',
  ],
  tools: ['body-atlas', 'dermatome-blaschko', 'bsa-tool'],
  facts: [
    { title: 'Words for places', body: '- Flexural: folds of elbow, knee, neck. Extensor: outer side, elbows, knees.\n- Intertriginous: skin on skin, as in armpit, groin, under the breast.\n- Acral: hands, feet, ears, nose. Palmoplantar: palms and soles.\n- Seborrheic: scalp, brows, folds beside the nose, ears, mid-chest.\n- Truncal, centripetal (moving inward), centrifugal (moving outward).\n- Photodistributed: where daylight falls.', src: ['fd-dermnet', 'fd-msdlesion'] },
    { title: 'Outer side or folds', body: '- Outer side: psoriasis, dermatitis herpetiformis (elbows, knees, buttocks, back of the scalp), erythema multiforme, dermatomyositis.\n- Folds of the limbs: atopic dermatitis after infancy.\n- Skin-on-skin folds: inverse psoriasis, Candida, erythrasma, [[hidradenitis]], seborrheic dermatitis.\nPsoriasis can sit in folds, and eczema on dark skin can sit on the outer side.', src: ['fd-aafp1', 'fd-msddh', 'fd-hs', 'fd-adsoc'] },
    { title: 'Atopic dermatitis moves with age', body: '- Infant: cheeks, scalp, trunk, outer limbs. The diaper area is usually clean.\n- Child: elbow and knee folds, nape, wrists, ankles.\n- Adolescent and adult: folds, hands, feet, neck, eyelids.\nA rash in the diaper area of an infant fits psoriasis, seborrheic dermatitis, irritant or Candida better.', src: ['fd-aapad'] },
    { title: 'Palms and soles', body: '- Common: secondary syphilis, Rocky Mountain spotted fever, hand, foot and mouth disease, erythema multiforme, Kawasaki disease, infant scabies, toxic shock, contact dermatitis.\n- Sometimes: psoriasis, lichen planus, drug rash, urticaria, acute HIV, meningococcal disease.\n- Rare or absent: pityriasis rosea, guttate psoriasis, varicella, roseola, fifth disease.\nRocky Mountain spotted fever starts on wrists and ankles and moves inward.', src: ['fd-aafp2', 'fd-hfmd', 'fd-aafp1'] },
    { title: 'Light', body: 'Daylight hits forehead, nose, cheeks, ears, V of the neck, outer forearms and backs of the hands. It leaves eyelids, the skin behind the ears, under the chin and the folds beside the nose clean.\n- Solar urticaria: within 30 minutes, gone in a day.\n- Polymorphous light eruption: hours to days later.\n- Lupus, drugs, porphyria: see [[light-rashes]] and [[cutaneous-lupus]].', src: ['fd-airborne', 'fd-photo', 'fd-exposed'] },
    { title: 'Airborne contact looks like light, with a twist', body: 'Plant dust, resins, sprays and preservatives in paint fall on the same open skin but also settle on eyelids, behind the ears, in the folds beside the nose and under the chin. Eyelids can be the only site. Check the triangle behind the ear: involved means airborne, clean means light.', src: ['fd-airborne', 'fd-exposed'] },
    { title: 'Face: three rashes, three maps', body: '- Acute lupus: cheeks and bridge of the nose, folds beside the nose clean. On the hands between the knuckles.\n- Dermatomyositis: takes the folds beside the nose, eyelids and the skin over the knuckles.\n- Seborrheic dermatitis: folds beside the nose, brows, scalp margin, with greasy scale.\nPsoriasis usually leaves the central face alone.', src: ['fd-lupus23', 'fd-aafp2', 'fd-aafp1'] },
    { title: 'Nerve: dermatome', body: 'Skin served by one spinal nerve: a band on one side that stops at the midline. Landmarks: T4 nipple, T6 xiphoid, T10 navel, C6 thumb, C7 middle finger, C8 little finger, L4 inner ankle, L5 top of the foot, S1 outer ankle. Neighbors overlap, so borders are soft. [[herpes-zoster]] is the disease of dermatomes.', src: ['fd-derma'] },
    { title: 'Clone: Blaschko lines', body: 'Paths that skin cells took in the embryo: V on the back, S or whorl on the flank, straight along the limbs. Blaschko drew them in 1901 from 83 patients with nevi and 63 with acquired linear disease. They follow no nerve, vessel or lymph channel.\n- Seen in incontinentia pigmenti, epidermal nevus, pigmentary mosaicism, lichen striatus.\n- Of 651 patients with pigmentary mosaicism 79% had this pattern.\nOther mosaic patterns: checkerboard, leaf-like, patchy, one-sided.', src: ['fd-mosaic'] },
    { title: 'Clue by contact', body: '- Straight lines: plants. Corners: tape, patch, buckle.\n- Navel: nickel snap or psoriasis.\n- Eyelids: nail varnish, mascara, eye drops.\n- Belt line, finger webs, wrists: scabies.\n- Fingertips: food, plants, dental resin.\nSee [[contact-dermatitis]].', src: ['fd-aafp1', 'fd-aafp2'] },
    { title: 'Folds of the diaper area', body: 'Irritant rash sits on the bulges that touch the diaper and usually spares the creases. Candida goes into the creases and throws satellite papules and pustules. Psoriasis is sharp, shiny and bright, or violet-brown on dark skin. See [[diaper-rash]].', src: ['fd-diaper'] },
    { title: 'Hands as a ruler', body: 'One hand of the patient, palm and closed fingers, is taken as 1% of body surface. Measured: 0.92% in adults, 1.06% in children, about 0.8% in Western adult series. The palm without fingers is half of it. So the hand overestimates a little in adults, more in men and in obesity.', src: ['fd-palm', 'fd-nines'], varies: true },
    { title: 'Rule of nines and Lund and Browder', body: '- Adult nines: head 9, each arm 9, front of trunk 18, back 18, each leg 18, genital area 1.\n- Infant: head 18, each leg 13.5.\n- Lund and Browder by age (under 1, 1 to 4, 5 to 9, 10 to 14, 15 and up): head 19, 17, 13, 11, 9. Each thigh 5.5, 6.5, 8, 8.5, 9. Each lower leg 5, 5, 5.5, 6, 6.5.\nFor a burn count partial and full thickness only: [[burns-erythroderma]].', src: ['fd-nines', 'fd-lund'] },
  ],
  traps: [
    'Looking at the spot the patient shows and nothing else.',
    'Using the adult rule of nines in a toddler: the head is counted at half its size.',
    'Missing syphilis because nobody looked at the palms and soles.',
    'Calling a rash of the eyelids and neck a sun rash. Light spares the lids.',
    'Taking a curling line for zoster. Nerves draw bands, clones draw curves.',
    'Measuring with your own hand instead of the child\'s.',
  ],
};
const DIST_Q: Question[] = [
  { id: 'distribution-1', topic: 'distribution', stem: 'A gardener has an itchy, scaly rash on the face, V of the neck and backs of the hands. Upper eyelids, the skin behind the ears and under the chin are also involved. What is most likely?', choices: ['Polymorphous light eruption', 'Phototoxic drug reaction', 'Acute cutaneous lupus', 'Airborne contact dermatitis'], answer: 3, why: 'Particles settle on eyelids, behind the ears and under the chin, and daylight does not reach there. The three others are light rashes and leave these shadow areas clean. Patch testing with plant allergens is the next step.', src: ['fd-airborne', 'fd-exposed'] },
  { id: 'distribution-2', topic: 'distribution', stem: 'A 4-year-old scald patient has the whole head and neck involved with partial-thickness burns. What percent is that by the Lund and Browder chart?', choices: ['About 9%', 'About 13%', 'About 19%', 'About 27%'], answer: 2, why: 'At 1 to 4 years the head counts 17% and the neck 2%. The adult value of 9% would halve the area and the fluid. At 5 to 9 years the head alone is 13%.', src: ['fd-lund'] },
  { id: 'distribution-3', topic: 'distribution', stem: 'A 26-year-old man with dark brown skin has brown scaly papules on the trunk, palms and soles, and swollen lymph nodes. He was told he has pityriasis rosea. What argues most against that?', choices: ['Lesions on palms and soles', 'Oval lesions on the trunk', 'Scale on the lesions', 'His age'], answer: 0, why: 'Pityriasis rosea spares palms and soles, and secondary syphilis typically involves them. Trunk, scale and age fit both. A blood test for syphilis settles it and should be sent for any such rash.', src: ['fd-aafp2'] },
  { id: 'distribution-4', topic: 'distribution', stem: 'A girl of 5 weeks has warty brown streaks that make a V over the spine and swirl over the flank. Which explanation fits?', choices: ['Virus spread along a spinal nerve', 'Clones of cells from embryonic life', 'Inflammation from scratching by the parents', 'Inflamed lymph vessels'], answer: 1, why: 'V on the back and whorls on the flank are Blaschko lines, the paths of cell clones. In a girl with this course think of incontinentia pigmenti and examine eyes, teeth and nervous system. A nerve gives a straight band at one level.', src: ['fd-mosaic'] },
  { id: 'distribution-5', topic: 'distribution', stem: 'An 8-month-old with light brown skin has itchy, scaly, darker patches on the cheeks and outer shins. The diaper area is clean. Which disease has this map?', choices: ['Seborrheic dermatitis', 'Infantile psoriasis', 'Candidal dermatitis', 'Atopic dermatitis'], answer: 3, why: 'Cheeks and outer limbs with a clean diaper area is atopic dermatitis of infancy. The three others like the diaper area. The folds become the main site only later in childhood.', src: ['fd-aapad', 'fd-diaper'] },
  { id: 'distribution-6', topic: 'distribution', stem: 'A 31-year-old woman has violet-brown erythema on the cheeks that also fills the folds beside the nose and covers the knuckles. Which disease does the map favor?', choices: ['Acute cutaneous lupus', 'Dermatomyositis', 'Rosacea', 'Polymorphous light eruption'], answer: 1, why: 'Dermatomyositis takes the folds beside the nose and the skin over the joints. Lupus tends to spare both and sits between the knuckles. Rosacea does not touch the hands, and a sun rash leaves the folds clean.', src: ['fd-lupus23'] },
  { id: 'distribution-7', topic: 'distribution', stem: 'Vesicles on a painful base run in a band from the spine to the front at the level of the navel, on the left only. Which level?', choices: ['T4', 'T6', 'T10', 'T12'], answer: 2, why: 'The navel lies in T10. T4 is the nipple line, T6 the lower end of the breastbone, and T12 runs just above the groin. A one-sided band that stops at the midline is zoster.', src: ['fd-derma'] },
];
const DIST_F: Flashcard[] = [
  { id: 'fc-distribution-1', topic: 'distribution', front: 'Sites that a light rash spares', back: 'Upper eyelids, behind the ears, under the chin, folds beside the nose.' },
  { id: 'fc-distribution-2', topic: 'distribution', front: 'Atopic dermatitis sites by age', back: 'Infant: cheeks, scalp, outer limbs. Child: elbow and knee folds, nape. Later: folds, hands, feet, eyelids, neck.' },
  { id: 'fc-distribution-3', topic: 'distribution', front: 'Rash on palms and soles: five to name first', back: 'Syphilis, Rocky Mountain spotted fever, hand, foot and mouth disease, erythema multiforme, Kawasaki disease. In infants scabies.' },
  { id: 'fc-distribution-4', topic: 'distribution', front: 'Blaschko lines', back: 'Paths of embryonic skin clones: V on the back, S or whorl on the flank, straight on the limbs.' },
  { id: 'fc-distribution-5', topic: 'distribution', front: 'T4, T6, T10', back: 'Nipple, xiphoid, navel.' },
  { id: 'fc-distribution-6', topic: 'distribution', front: 'One hand of the patient in percent of body surface', back: 'About 1% with fingers (0.92 in adults, 1.06 in children). Palm alone about 0.5%.' },
  { id: 'fc-distribution-7', topic: 'distribution', front: 'Head and one leg: infant and adult', back: 'Infant: 18% (nines) and 13.5%. Adult: 9% and 18%.' },
  { id: 'fc-distribution-8', topic: 'distribution', front: 'Intertriginous', back: 'Skin on skin: armpits, groin, under the breasts, between the toes.' },
  { id: 'fc-distribution-9', topic: 'distribution', front: 'Rocky Mountain spotted fever: where does the rash start?', back: 'Wrists and ankles, then inward to the trunk and out to palms and soles.' },
];
const DIST_C: CaseFile[] = [
  { id: 'case-distribution-1', topic: 'distribution', title: 'Hot bath water', setting: 'Emergency department, a 2-year-old girl with medium brown skin, 12 kg', takeaway: 'Child chart, blistered skin only, the child\'s own hand. And look at the pattern: water leaves a story.', src: ['fd-lund', 'fd-palm', 'fd-nines'],
    steps: [
      { prompt: 'She pulled down a pan of hot water. Blisters and raw, moist skin cover the front of the trunk and half of the front of one arm. The rest of the arm is only pink-brown and dry. What do you count?', choices: [
        { text: 'All skin with a color change', feedback: 'Plain erythema is superficial and is left out.' },
        { text: 'Blistered and raw skin only', correct: true, feedback: 'Partial and full thickness make the percent.' },
        { text: 'Raw skin only, without the blisters', feedback: 'A blister is already partial thickness.' }] },
      { prompt: 'Which chart do you use?', choices: [
        { text: 'Adult rule of nines, it is quicker', feedback: 'It gives the head 9% in place of 17%, and the legs too much.' },
        { text: 'Lund and Browder, 1 to 4 years', correct: true, feedback: 'Front of trunk 13%, each arm 4 + 3 + 2.5%.' },
        { text: 'Your own hand as 1%', feedback: 'Your hand is about 3% of a toddler.' }] },
      { prompt: 'Front of the trunk 13%, and about 2 of her hands on the arm. What is your estimate?', choices: [
        { text: 'About 8%', feedback: 'Too low. The trunk alone is 13%.' },
        { text: 'About 15%', correct: true, feedback: '13 + 2. Over 10% in a child means fluids and a burn center.' },
        { text: 'About 30%', feedback: 'That would be front and back together.' }] },
      { prompt: 'What else does the map have to tell you?', choices: [
        { text: 'Whether the pattern fits the story', correct: true, feedback: 'Splash marks that thin out downward fit a pull-down. A sharp glove or stocking line, or both buttocks, would not.' },
        { text: 'Which antibiotic to give by mouth', feedback: 'Not a question of site, and none is given for prevention.' },
        { text: 'Which blood group she has', feedback: 'No.' }] },
    ] },
  { id: 'case-distribution-2', topic: 'distribution', title: 'Look at the soles', setting: 'Urgent care, a 29-year-old man with dark brown skin', takeaway: 'Trunk plus palms and soles changes the list and the test. Always ask for the shoes to come off.', src: ['fd-aafp1', 'fd-aafp2'],
    steps: [
      { prompt: 'He has a rash on the trunk for 2 weeks: many oval, slightly scaly, copper to dark brown papules. It does not itch. What do you do before naming it?', choices: [
        { text: 'Prescribe a steroid cream for two weeks', feedback: 'You have seen half of the body.' },
        { text: 'Have him undress and take off his socks', correct: true, feedback: 'Palms and soles carry the same papules with a small rim of scale.' },
        { text: 'Order an allergy panel', feedback: 'It answers nothing here.' }] },
      { prompt: 'Which disease on your list goes down now?', choices: [
        { text: 'Pityriasis rosea', correct: true, feedback: 'It spares palms and soles as a rule.' },
        { text: 'Secondary syphilis', feedback: 'It goes up.' },
        { text: 'Rocky Mountain spotted fever', feedback: 'It takes palms and soles, but two weeks without fever does not fit.' }] },
      { prompt: 'Which places do you look at next?', choices: [
        { text: 'Only the back of the knees', feedback: 'That is the map for eczema.' },
        { text: 'Mouth, genital and anal skin, scalp, lymph nodes', correct: true, feedback: 'Gray patches in the mouth and moth-eaten hair loss belong to the same disease.' },
        { text: 'The fingernails under the dermatoscope', feedback: 'Little gain at this point.' }] },
      { prompt: 'Which test do you send today?', choices: [
        { text: 'Skin biopsy, then wait for the result', feedback: 'Slower, and blood answers it.' },
        { text: 'KOH from the sole', feedback: 'Reasonable for one scaly sole, not for this map.' },
        { text: 'Syphilis serology with HIV test', correct: true, feedback: 'Treponemal and nontreponemal tests are positive in nearly all at this stage.' }] },
    ] },
];

/* ─────────────────────────── 5. bedside tests ─────────────────────────── */
const TESTS_T: Topic = {
  id: 'bedside-tests', name: 'Bedside tests and biopsy', short: 'Tests', pillar: 'basics', hue: 200, icon: 'Microscope',
  oneLiner: 'A scraping, a lamp, a glass and a punch answer most questions, if the sample comes from the right place.',
  bigIdeas: [
    'If it scales, scrape it. A KOH slide takes minutes and saves months of the wrong cream.',
    'Every test has a place: the edge for fungus, the burrow for mites, the blister floor for herpes, the skin beside the blister for antibodies.',
    'A negative slide lowers the chance of disease. It does not bring it to zero.',
    'Inflammation: punch. Panniculitis: deep. Pigmented tumor: all of it, with its full depth.',
    'Two questions need two pieces in two media: formalin for histology, Michel medium for immunofluorescence.',
  ],
  tools: ['scope-bench', 'biopsy-picker', 'woods-lamp'],
  facts: [
    { title: 'KOH preparation', body: '- What: potassium hydroxide dissolves keratin, and fungi stay visible.\n- How: scrape the active edge with a No. 10 blade, 10 to 20% KOH, cover slip, warm to just short of boiling, look with the 10× objective, then 40×. If negative, look again after 30 to 60 minutes.\n- Positive for dermatophytes: long threads of even width with cross-walls that run across cell borders.\n- Candida: budding yeast with pseudohyphae. Malassezia: short rods and round yeast in clusters.\n- Children: a curved blade or a wet swab frightens less than a scalpel.', src: ['fd-kohtech'] },
    { title: 'How good is KOH?', body: 'For tinea of the feet (460 patients, clinical judgment as the standard): sensitivity 73.3% (95% CI 66.3 to 79.5) and specificity 42.5%. Culture: 41.7% and 77.7%. The smear finds more, the culture proves more. The low specificity reflects the standard used: feet that look healed can still carry fungus. Take a culture for scalp and nail before an oral drug.', src: ['fd-koh10'] },
    { title: 'Scabies: oil, tape, dermatoscope', body: '- Mineral oil on a burrow, scrape it all, look at low power. Mite, egg or droppings: any one is proof. KOH dissolves them within an hour or two.\n- In 125 patients: dermoscopy sensitivity 83% and specificity 46%, tape 68%, scraping 46%. Scraping and tape had specificity 100%.\n- Meta-analysis 2023: scraping 56%, tape 68%, dermoscopy 75% sensitive.\nSo a clean slide never rules it out. See [[infestations]].', src: ['fd-walter11', 'fd-mite23', 'fd-kohtech'], updated: 'Updated 2023' },
    { title: 'Tzanck smear', body: 'Open a fresh vesicle, scrape its floor, dry, stain with Giemsa. Multinucleated giant cells mean herpes simplex or varicella-zoster, without telling which. Round single cells with a pale halo (acantholytic cells) mean pemphigus.\n- Against PCR in 98 patients: positive in 61.2% against 79.6%, sensitivity 76.9%, specificity 100%.\n- PCR of the blister floor is the better test where you have it.', src: ['fd-tzanck07', 'fd-tzanck86'] },
    { title: 'Wood lamp', body: 'Long-wave ultraviolet, peak 365 nm. Warm it for a minute, dark room, 4 to 5 inches away, skin not freshly washed.\n- Coral red: erythrasma.\n- Blue-green hair: Microsporum. Dull blue: T. schoenleinii. No glow: T. tonsurans, the leading US cause of tinea capitis.\n- Green: Pseudomonas. Yellow-orange: pityriasis versicolor.\n- Bright blue-white, sharp: vitiligo.\n- Darker and sharper: pigment in the epidermis. No change: pigment in the dermis.\n- False glow: lint, soap, ointment, highlighter.', src: ['fd-wood', 'fd-pih'] },
    { title: 'Diascopy', body: 'Press a glass slide or tumbler on the lesion.\n- Fades: blood in vessels (erythema, wheal, telangiectasia).\n- Stays: blood outside vessels (purpura) or pigment.\n- Yellow-brown rest: granuloma, as in sarcoidosis.\nOn dark skin test the palms, soles, mouth and inner eyelids. A meningococcal rash can blanch at first, so repeat it.', src: ['fd-nhs', 'fd-blood'] },
    { title: 'Dermatoscope', body: 'A lens of about 10× with light that cuts the surface glare.\n- Nonpolarized: touches the skin with a film of liquid, best for the surface.\n- Polarized: no contact needed, sees deeper, down to the papillary dermis, best for vessels.\n- Melanin by depth: black at the top, brown at the junction, gray to blue in the dermis.\nIt improves diagnosis only in trained hands. Untrained users do worse than with the naked eye. See [[dermoscopy]].', src: ['fd-dermo13'] },
    { title: 'Signs you make with a finger', body: '- Dermatographism: a firm stroke raises a wheal in 5 to 10 minutes that lasts 15 to 30. In 2 to 5% of people.\n- Darier sign: rubbing a mast cell lesion makes it swell. Do not provoke large ones in infants.\n- Nikolsky sign: sideways pressure moves the epidermis. For pemphigus, on normal skin 38% sensitive and 100% specific, at a blister edge 69% and 94%. Also in scalded skin syndrome and necrolysis.\n- Asboe-Hansen sign: pressing a blister spreads it.\n- Auspitz sign: pinpoint bleeding under psoriasis scale.', src: ['fd-dgraph', 'fd-nik', 'fd-msdlesion', 'fd-msdpv'] },
    { title: 'Patch test and prick test: two questions', body: '- Patch test: delayed (T cell) allergy, allergic contact dermatitis. Allergens on the upper back for 48 hours, second reading 72 to 144 hours after placement. No strong steroid or tan on the back.\n- Prick test: immediate (IgE) allergy, wheal within 15 to 20 minutes. For hives, food, venom.\nA prick test does not find the cause of a contact rash, and a patch test does not find the cause of hives.', src: ['fd-patch'] },
    { title: 'Which biopsy', body: '- Superficial shave, under 1 mm deep: raised epidermal lesions, suspected basal cell carcinoma.\n- Deep scoop (saucerization), 1 to 4 mm: wide flat pigmented lesions, below the base.\n- Punch, to the fat: rashes, blisters, scalp. 3 to 4 mm is the usual size.\n- Deep ellipse: panniculitis.\n- Suspected melanoma: the whole lesion with 1 to 3 mm of rim. A punch is enough only when it takes all of a small one.', src: ['fd-bx11', 'fd-elston'] },
    { title: 'Where in the lesion', body: '- Rash: a well-developed, untreated, unscratched lesion.\n- Blister: the edge of a small, fresh one.\n- Vasculitis: the center of a new spot, ideally under 24 hours old, at most 48.\n- Annular lesion: the raised edge. Ulcer: the edge with some floor.\n- Immunofluorescence for blistering disease: normal-looking skin within 1 cm of a blister (many labs: 3 to 4 mm). Dermatitis herpetiformis: 1 to 3 mm away.\n- For lupus: an established lesion, over 6 months old if possible.\nAvoid the lower leg when you can.', src: ['fd-jcaddif', 'fd-ucdif', 'fd-bx11', 'fd-elston'], varies: true },
    { title: 'What it travels in', body: '- Histology: 10% formalin, one jar per piece, site and side on each label.\n- Immunofluorescence: Michel or Zeus medium, good for 2 weeks at room temperature. Saline gauze only when the lab agrees and gets it within 24 to 48 hours. Two minutes in formalin ruin a pemphigus specimen.\n- Culture: sterile saline or gauze, fresh, never formalin.\n- On the form: age, site, how long, which drugs, your top three diagnoses.', src: ['fd-jcaddif', 'fd-bx11'] },
    { title: 'After the punch', body: 'Aluminum chloride 20% stops small bleeding. Wounds up to 4 mm may heal open or take one stitch, larger ones are closed. Stitches out: face 3 to 5 days, scalp and arms 7 to 10, trunk and legs 10 to 14, palms and soles 14 to 21. Infection, if it comes, shows in the first days. Warn about a scar and about keloids on chest, shoulders and ears.', src: ['fd-bx11'] },
  ],
  traps: [
    'Scraping the clear center of the ring. The fungus is at the scaly edge.',
    'Reading the net of cell borders or a cotton fiber as hyphae. Hyphae cross the cells.',
    'Ruling out tinea capitis because the Wood lamp stayed dark.',
    'Ruling out scabies because one scraping was clean.',
    'Putting the immunofluorescence piece in formalin, or taking it from inside the blister.',
    'A superficial shave of a dark, changing spot: the depth is lost for good.',
  ],
};
const TESTS_Q: Question[] = [
  { id: 'bedside-tests-1', topic: 'bedside-tests', stem: 'A 5-year-old Black boy has a scaly patch on the scalp with broken hairs and black dots. The Wood lamp shows no glow. What is the best conclusion?', choices: ['Tinea capitis is excluded', 'It must be alopecia areata, so inject a steroid into the patch', 'Tinea capitis is still likely, so send hair for KOH and culture', 'The lamp is broken'], answer: 2, why: 'Trichophyton tonsurans causes most US cases and does not fluoresce. Scale and black dots keep tinea at the top. Alopecia areata leaves smooth skin without scale.', src: ['fd-wood'] },
  { id: 'bedside-tests-2', topic: 'bedside-tests', stem: 'You suspect bullous pemphigoid. Where do you take the piece for direct immunofluorescence?', choices: ['Normal-looking skin close to a blister', 'The center of the largest blister', 'A crusted old erosion', 'Healthy skin at the same height of the opposite limb'], answer: 0, why: 'Beside the blister, within 1 cm and in many labs within 3 to 4 mm, the antibody line is whole. Inside the blister and in erosions enzymes digest it. Far away there may be too little.', src: ['fd-jcaddif', 'fd-ucdif'] },
  { id: 'bedside-tests-3', topic: 'bedside-tests', stem: 'Palpable purpura appeared on the legs of a 7-year-old over 4 days. Which spot gives the best chance to see immune deposits?', choices: ['A brown spot from day 1', 'A necrotic spot', 'Normal-looking skin 5 mm beside a spot', 'A spot that was not there yesterday'], answer: 3, why: 'Immune complexes are cleared fast. A lesion under 24 hours old is best and one over 48 hours often gives a false negative. Unlike in blistering disease the piece is taken from the lesion.', src: ['fd-jcaddif', 'fd-ucdif'] },
  { id: 'bedside-tests-4', topic: 'bedside-tests', stem: 'Before scraping you think the chance of scabies is 60%. The slide is clean. Scraping finds 46% of cases and has no false positives. What is the chance now?', choices: ['About 5%', 'About 20%', 'About 45%', 'About 60%'], answer: 2, why: 'Missed cases: 0.60 × 0.54 = 0.324. True negatives: 0.40. So 0.324 ÷ 0.724 = 45%. A clean slide barely moves the estimate, which is why treatment follows the history, the burrow and the itching household.', src: ['fd-walter11'] },
  { id: 'bedside-tests-5', topic: 'bedside-tests', stem: 'A 45-year-old woman with brown skin has tender deep lumps on both shins. You want histology. Which technique?', choices: ['Superficial shave', 'Deep ellipse into the fat', '2 mm punch', 'Scraping with KOH and oil'], answer: 1, why: 'The process is in the septa of the fat, so the specimen must contain enough fat. A 2 mm punch often leaves it behind, and shave and scraping stay in the epidermis. Typical erythema nodosum may need no biopsy at all.', src: ['fd-bx11', 'fd-elston'] },
  { id: 'bedside-tests-6', topic: 'bedside-tests', stem: 'A brown scaly patch in the groin of a 50-year-old man glows coral red under the Wood lamp. What is it?', choices: ['Tinea cruris', 'Candidal intertrigo', 'Inverse psoriasis', 'Erythrasma'], answer: 3, why: 'Porphyrin made by Corynebacterium minutissimum glows coral red. Tinea, psoriasis and Candida in the same fold do not. Recent washing can remove the glow, so ask.', src: ['fd-wood'] },
  { id: 'bedside-tests-7', topic: 'bedside-tests', stem: 'A nurse has itchy, cracked hands for months. Which test looks for the allergen behind it?', choices: ['Skin prick test with latex, foods, pollen and house dust', 'Total serum IgE', 'Patch test read at 48 hours and again at day 3 to 6', 'Open application read after 15 minutes'], answer: 2, why: 'Allergic contact dermatitis is delayed, T cell driven and slow, so allergens stay on for 48 hours and need a late reading. Prick tests, IgE and a 15-minute reading look for immediate allergy, which gives hives.', src: ['fd-patch'] },
];
const TESTS_F: Flashcard[] = [
  { id: 'fc-bedside-tests-1', topic: 'bedside-tests', front: 'KOH: where do you scrape?', back: 'The active scaly edge. For the scalp: broken hairs and scale.' },
  { id: 'fc-bedside-tests-2', topic: 'bedside-tests', front: 'Hyphae or artifact?', back: 'Hyphae cross the cell borders, have even width, cross-walls and branches. Artifact follows the borders.' },
  { id: 'fc-bedside-tests-3', topic: 'bedside-tests', front: 'Wood lamp: coral red, blue-green, blue-white', back: 'Erythrasma, Microsporum hair, vitiligo.' },
  { id: 'fc-bedside-tests-4', topic: 'bedside-tests', front: 'Multinucleated giant cells on a Tzanck smear', back: 'Herpes simplex or varicella-zoster. PCR tells which.' },
  { id: 'fc-bedside-tests-5', topic: 'bedside-tests', front: 'Immunofluorescence for a blistering disease: site and medium', back: 'Normal-looking skin beside a blister. Michel or Zeus medium, never formalin.' },
  { id: 'fc-bedside-tests-6', topic: 'bedside-tests', front: 'Vasculitis: which spot do you biopsy?', back: 'The center of a new palpable spot, ideally under 24 hours old.' },
  { id: 'fc-bedside-tests-7', topic: 'bedside-tests', front: 'Nikolsky sign', back: 'Sideways pressure moves the epidermis: pemphigus, scalded skin syndrome, necrolysis. Usually negative in pemphigoid.' },
  { id: 'fc-bedside-tests-8', topic: 'bedside-tests', front: 'Darier sign', back: 'Swelling after rubbing a mast cell lesion.' },
  { id: 'fc-bedside-tests-9', topic: 'bedside-tests', front: 'Patch test or prick test?', back: 'Patch: delayed allergy, contact dermatitis, 48 hours plus a late reading. Prick: immediate allergy, 15 to 20 minutes.' },
  { id: 'fc-bedside-tests-10', topic: 'bedside-tests', front: 'Stitches out: face, scalp, trunk, sole', back: '3 to 5 days, 7 to 10, 10 to 14, 14 to 21.' },
];
const TESTS_C: CaseFile[] = [
  { id: 'case-bedside-tests-1', topic: 'bedside-tests', title: 'Three creams, no slide', setting: 'Family clinic, a 10-year-old girl with light brown skin', takeaway: 'If it scales, scrape it before the first cream. Steroid hides tinea and lets it spread.', src: ['fd-kohtech', 'fd-koh10', 'fd-aafp1'],
    steps: [
      { prompt: 'A patch on the forearm has grown for 2 months under triamcinolone. It is 7 cm, brown-violet, with little scale and a few pustules at the edge. What do you do first?', choices: [
        { text: 'Change to a stronger steroid', feedback: 'It grew under a steroid. That is a clue.' },
        { text: 'Scrape the edge for KOH', correct: true, feedback: 'Two minutes, and it changes the treatment.' },
        { text: 'Take a swab for bacteria', feedback: 'Pustules in tinea belong to the fungus.' }] },
      { prompt: 'At 10× you see a net of lines that follows the borders of every cell, and one long blue thread without cross-walls. What is that?', choices: [
        { text: 'Hyphae of a dermatophyte', feedback: 'They would cross the cells and have cross-walls.' },
        { text: 'Pseudohyphae and buds of Candida', feedback: 'They look like chains of sausages with buds.' },
        { text: 'Cell borders and a clothing fiber', correct: true, feedback: 'The two usual artifacts.' }] },
      { prompt: 'What next with this slide?', choices: [
        { text: 'Call it negative and stop', feedback: 'About a quarter of true cases are missed by one smear.' },
        { text: 'Warm it, wait 30 to 60 minutes, look again, and scrape more edge', correct: true, feedback: 'Now branching threads with cross-walls run across the cells.' },
        { text: 'Add mineral oil', feedback: 'That is for mites.' }] },
      { prompt: 'KOH is positive. The steroid has pushed the fungus into the follicles, which explains the pustules. Which treatment fits?', choices: [
        { text: 'Topical antifungal together with the same steroid', feedback: 'The steroid is why it went deep.' },
        { text: 'Oral antibiotic', feedback: 'No bacteria involved.' },
        { text: 'Stop the steroid and give an oral antifungal', correct: true, feedback: 'Follicular tinea is out of reach for a cream. Doses are in the tinea topic.' }] },
    ] },
  { id: 'case-bedside-tests-2', topic: 'bedside-tests', title: 'The wrong jar', setting: 'Dermatology clinic, a 48-year-old man with dark brown skin and painful mouth sores', takeaway: 'Plan the two pieces before the first cut: where, how deep, which jar, what to write.', src: ['fd-jcaddif', 'fd-msdpv', 'fd-nik', 'fd-bx11'],
    steps: [
      { prompt: 'After 3 months of mouth erosions he now has soft blisters on the chest that break within hours. Which finger test helps at the bedside?', choices: [
        { text: 'Sideways pressure at the blister edge', correct: true, feedback: 'The epidermis slides: Nikolsky sign, 69% sensitive and 94% specific for pemphigus at the edge.' },
        { text: 'A stroke with a tongue blade on the back', feedback: 'That is for dermatographism.' },
        { text: 'Rubbing a brown spot', feedback: 'That is Darier sign, for mast cells.' }] },
      { prompt: 'Where do you take the piece for histology?', choices: [
        { text: 'The floor of an old, dry erosion', feedback: 'No epidermis is left to show the split.' },
        { text: 'The edge of a fresh small blister', correct: true, feedback: 'You will see basal cells left standing like tombstones and a split above them.' },
        { text: 'Normal skin far away', feedback: 'Nothing to see with ordinary stains.' }] },
      { prompt: 'The assistant drops the second piece, meant for immunofluorescence, into formalin and takes it out after 5 minutes. What do you do?', choices: [
        { text: 'Rinse it and send it in Michel medium', feedback: 'Two minutes in formalin are enough to lose the signal in pemphigus.' },
        { text: 'Send it anyway with a note', feedback: 'A false negative report is worse than none.' },
        { text: 'Take a new piece beside a blister', correct: true, feedback: 'Straight into Michel or Zeus medium.' }] },
      { prompt: 'The new piece shows IgG between the cells like a net. Which disease and which antigen?', choices: [
        { text: 'Bullous pemphigoid, BP180', feedback: 'That is a line at the junction.' },
        { text: 'Pemphigus vulgaris, desmoglein 3', correct: true, feedback: 'With skin disease desmoglein 1 is hit as well.' },
        { text: 'Dermatitis herpetiformis, transglutaminase 3', feedback: 'That is IgA in grains in the papillae.' }] },
      { prompt: 'The two punch wounds on the trunk were 4 mm and each has one stitch. When do the stitches come out?', choices: [
        { text: 'After 3 to 5 days', feedback: 'That is for the face.' },
        { text: 'After 10 to 14 days', correct: true, feedback: 'Trunk skin is under tension and heals more slowly.' },
        { text: 'After 21 to 28 days', feedback: 'Too long: track marks.' }] },
    ] },
];

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [STRUCTURE, LANGUAGE, TONES_T, DIST, TESTS_T],
  questions: [...STRUCTURE_Q, ...LANGUAGE_Q, ...TONES_Q, ...DIST_Q, ...TESTS_Q],
  flashcards: [...STRUCTURE_F, ...LANGUAGE_F, ...TONES_F, ...DIST_F, ...TESTS_F],
  cases: [...STRUCTURE_C, ...LANGUAGE_C, ...TONES_C, ...DIST_C, ...TESTS_C],
  notConfirmed: [
    'The ILDS 2016 glossary was read as abstract only. Its size cut-offs (1 cm) come from DermNet and from a 2021 review that reproduce the wording.',
    'Epidermal turnover: 28 days (MSD Manual) and 26 to 27 days (a 1961 study quoted by BioNumbers). Longer values in other texts were not traced to their source.',
    'Fitzpatrick 1988 and the textbook image study (Adelekun 2021) are closed. Their content was read in an open 2026 Cutis review and in STAT News.',
    'The site maps in the body atlas follow the two AAFP tables where they list the disease. Maps for acne, porphyria cutanea tarda, pityriasis versicolor, inverse psoriasis and guttate psoriasis, and the graded color, are standard teaching drawn without a counted source.',
    'The share of each small region inside a Lund and Browder part (for example knee within thigh) is our own division.',
    'The yellow-brown rest of granulomas under a glass slide, the timing of skin prick tests (15 to 20 minutes) and the search for cancer in laminin 332 pemphigoid are standard teaching that was not opened in a primary source here.',
    'Pooled scabies test values (2023) differ between the abstract and the results section of that paper. The results section was used.',
    'The KOH figures use clinical judgment six weeks into a trial as the standard, which lowers the measured specificity.',
    'The JAAD review of biopsy sites (Elston 2016) was read as abstract only. Sites, times and media come from two open laboratory guides and AAFP 2011.',
    'FDA guidance on pulse oximeters was a draft in January 2025. No final version was found in December 2026.',
  ],
};
