import type { CaseFile, Domain, Fact, Flashcard, Question, Source, Topic } from '../types';

/* Every number here is checked in derm-work/verified-tx.md. */
const SOURCES: Source[] = [
  { id: 'tx-msdpotency', label: 'MSD Manual Professional: Relative potency of selected topical corticosteroids', year: 2025, url: 'https://www.merckmanuals.com/professional/multimedia/table/relative-potency-of-selected-topical-corticosteroids' },
  { id: 'tx-aafp21', label: 'Stacey SK, McEleney M. Topical corticosteroids: choice and application. Am Fam Physician 2021', year: 2021, url: 'https://www.aafp.org/pubs/afp/issues/2021/0315/p337.html' },
  { id: 'tx-ftuleaf', label: 'NHS Grampian: Fingertip units for topical steroids (table after Long, Mills and Finlay 1998)', year: 2025, url: 'https://www.hi-netgrampian.scot.nhs.uk/wp-content/uploads/2025/05/Eczema-finger-tip-units.pdf', note: 'leaflet that restates the 1998 paper; the paper itself is closed' },
  { id: 'tx-ftu', label: 'DermNet. Fingertip unit', year: 2023, url: 'https://dermnetnz.org/topics/fingertip-unit' },
  { id: 'tx-hpa18', label: 'Wood Heickman LK and others. Hypothalamic-pituitary-adrenal axis suppression following cutaneous corticosteroids in children: a meta-analysis. Horm Res Paediatr 2018', year: 2018, url: 'https://karger.com/Article/PDF/489125' },
  { id: 'tx-cochtcs22', label: 'Lax SJ and others. Strategies for using topical corticosteroids in children and adults with eczema. Cochrane Database Syst Rev 2022', year: 2022, url: 'https://www.cochrane.org/evidence/CD013356_what-best-way-use-topical-corticosteroids-treat-people-eczema', note: 'summary page' },
  { id: 'tx-clobelabel', label: 'DailyMed: Clobetasol propionate cream 0.05%', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=fd03e8b3-f22b-4b9a-a4a4-225c2ff00473' },
  { id: 'tx-davari20', label: 'Davari DR and others. Current perspectives on the management of infantile atopic dermatitis (label ages table). J Asthma Allergy 2020', year: 2020, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7652565/table/t0001' },
  { id: 'tx-tswnih', label: 'NIH news release: Topical steroid withdrawal diagnostic criteria defined by NIH researchers, March 2025', year: 2025, url: 'https://www.nih.gov/news-events/news-releases/topical-steroid-withdrawal-diagnostic-criteria-defined-nih-researchers' },
  { id: 'tx-tswmhra', label: 'MHRA Drug Safety Update: Topical corticosteroids and the risk of topical steroid withdrawal reactions', year: 2021, url: 'https://www.gov.uk/drug-safety-update/topical-corticosteroids-information-on-the-risk-of-topical-steroid-withdrawal-reactions.' },
  { id: 'tx-dncort', label: 'DermNet CME: Topical corticosteroids (absorption by site)', year: 2023, url: 'https://dermnetnz.org/cme/dermatitis/corticosteroids' },
  { id: 'tx-nps', label: 'Australian Prescriber: Rational use of topical corticosteroids', year: 2013, url: 'https://www.nps.org.au/australian-prescriber/articles/rational-use-of-topical-corticosteroids' },
  { id: 'tx-sptcs', label: 'StatPearls: Topical corticosteroids', year: 2024, url: 'https://www.ncbi.nlm.nih.gov/books/NBK532940/' },
  { id: 'tx-stripped', label: 'Percutaneous absorption of hydrocortisone, whole against stripped skin. J Soc Cosmet Chem 1960', year: 1960, url: 'https://library.scconline.org/v011n03/35', note: 'review page citing Malkinson' },
  { id: 'tx-apples', label: 'Paller AS and others. No evidence of increased cancer incidence in children using topical tacrolimus (APPLES). J Am Acad Dermatol 2020', year: 2020, url: 'https://pubmed.ncbi.nlm.nih.gov/32246968/', note: 'abstract' },
  { id: 'tx-taclabel', label: 'DailyMed: Tacrolimus ointment 0.03% and 0.1%', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1bf44a84-14fd-4f80-ad8a-99b1431d631f' },
  { id: 'tx-pimelabel', label: 'DailyMed: Pimecrolimus cream 1%', year: 2009, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=6f94f6e7-3218-4271-86b5-2265b68d920d', note: 'older repackaged label' },
  { id: 'tx-crisalabel', label: 'DailyMed: Eucrisa (crisaborole) ointment 2%', year: 2023, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=609b77de-1ca3-4783-b8f5-01a9c0f1d77d' },
  { id: 'tx-roflabel', label: 'US prescribing information: Zoryve (roflumilast) cream', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215985s015sdn642lbl.pdf' },
  { id: 'tx-rof26', label: 'FDA approves roflumilast cream 0.3% for plaque psoriasis down to age 2. Dermatology Times, June 2026', year: 2026, url: 'https://www.dermatologytimes.com/view/fda-approves-roflumilast-cream-0-3-for-plaque-psoriasis-down-to-age-2', note: 'news report' },
  { id: 'tx-roffoam', label: 'Prescribing information: Zoryve (roflumilast) topical foam 0.3%', year: 2025, url: 'https://drugs.com/pro/zoryve-foam.html' },
  { id: 'tx-taplabel', label: 'US prescribing information: Vtama (tapinarof) cream', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/215272s002lbl.pdf' },
  { id: 'tx-ruxlabel', label: 'US prescribing information: Opzelura (ruxolitinib) cream', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215309s009sdn953lbl.pdf' },
  { id: 'tx-delgolabel', label: 'DailyMed: Anzupgo (delgocitinib) cream', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=a59bf36e-6f04-4b47-b385-8040c95f040c' },
  { id: 'tx-delgoteen', label: 'FDA approves delgocitinib cream for teens with chronic hand eczema. Dermatology Times, December 2026', year: 2026, url: 'https://www.dermatologytimes.com/view/fda-approves-delgocitinib-anzupgo-cream-teens-chronic-hand-eczema', note: 'news report' },
  { id: 'tx-dnvehicle', label: 'DermNet. Topical formulations', year: 2023, url: 'https://dermnetnz.org/treatments/topical-formulations.html' },
  { id: 'tx-vehicle23', label: 'Oliveira R, Almeida IF. Patient-centric design of topical dermatological medicines. Pharmaceuticals 2023', year: 2023, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10144586' },
  { id: 'tx-niceemol', label: 'NICE QS44: Atopic eczema in under 12s, provision of emollients', year: 2013, url: 'https://nice.org.uk/guidance/qs44/chapter/Quality-statement-4-Provision-of-emollients' },
  { id: 'tx-bleach17', label: 'Chopra R and others. Efficacy of bleach baths in atopic dermatitis: systematic review and meta-analysis. Ann Allergy Asthma Immunol 2017', year: 2017, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5726436' },
  { id: 'tx-bakaa22', label: 'Bakaa L and others. Bleach baths for atopic dermatitis: systematic review and meta-analysis. Ann Allergy Asthma Immunol 2022', year: 2022, url: 'https://hsrc.himmelfarb.gwu.edu/gwhpubs/517', note: 'abstract' },
  { id: 'tx-aaptx', label: 'American Academy of Pediatrics. Treatment of atopic dermatitis (patient care pages)', year: 2025, url: 'https://www.aap.org/en/patient-care/atopic-dermatitis/treatment-of-atopic-dermatitis/' },
  { id: 'tx-aaaaibleach', label: 'AAAAI. Bleach bath recipe for skin conditions', year: 2024, url: 'https://www.aaaai.org/tools-for-the-public/conditions-library/allergies/bleach-bath-recipe-for-skin-conditions' },
  { id: 'tx-salicylic', label: 'Prescribing information: Salicylic acid 6% cream', year: 2024, url: 'https://www.drugs.com/pro/salicylic-acid.html' },
  { id: 'tx-smack96', label: 'Smack DP and others. Infection and allergy incidence in ambulatory surgery patients using white petrolatum vs bacitracin ointment. JAMA 1996', year: 1996, url: 'https://www.ncbi.nlm.nih.gov/pubmed/8805732/', note: 'abstract' },
  { id: 'tx-pretermtop', label: 'Sathiyamurthy S and others. Antiseptic use in the neonatal intensive care unit: an evidence based review. World J Clin Pediatr 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4857229' },
  { id: 'tx-jtf', label: 'Atopic dermatitis: updated guidelines from the AAAAI/ACAAI Joint Task Force. Am Fam Physician 2024', year: 2024, url: 'https://www.aafp.org/pubs/afp/issues/2024/1000/practice-guidelines-atopic-dermatitis.html', note: 'summary of the guideline' },
  { id: 'tx-aadped26', label: 'Guideline Central. AAD atopic dermatitis in pediatric patients: recommendation list, April 2026', year: 2026, url: 'https://www.guidelinecentral.com/insights/apr-2026-add-atopicdermatitispediatricpatients-guideline-spotlight/', note: 'summary of the guideline' },
  { id: 'tx-aadnpf20', label: 'Chat VS and others. Translating the 2020 AAD-NPF guidelines on systemic nonbiologics for psoriasis. Cutis 2021', year: 2021, url: 'https://blogs.the-hospitalist.org/content/translating-2020-aad-npf-guidelines-care-management-psoriasis-systemic-nonbiologics-clinical', note: 'review of the guideline' },
  { id: 'tx-cdcvac', label: 'CDC General Best Practices for Immunization: Altered immunocompetence', year: 2024, url: 'https://cdc.gov/vaccines/hcp/imz-best-practices/altered-immunocompetence.html' },
  { id: 'tx-azasps', label: 'NHS Specialist Pharmacy Service: Azathioprine monitoring', year: 2025, url: 'https://sps.nhs.uk/monitorings/azathioprine-monitoring/' },
  { id: 'tx-mmflabel', label: 'US prescribing information: CellCept (mycophenolate mofetil)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/050723s056s058lbl.pdf' },
  { id: 'tx-dapsone24', label: 'Lovell KK and others. Dapsone use in dermatology. Am J Clin Dermatol 2024', year: 2024, url: 'https://link.springer.com/10.1007/s40257-024-00879-8' },
  { id: 'tx-hcq21', label: 'ACR, AAD, RDS and AAO joint statement on hydroxychloroquine use and retinal toxicity', year: 2021, url: 'https://www.aao.org/clinical-statement/acr-aad-rds-aao-2020-joint-statement-on-hydroxychl-2' },
  { id: 'tx-taper24', label: 'Beuschlein F and others. ESE and Endocrine Society guideline: glucocorticoid-induced adrenal insufficiency. 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11180513' },
  { id: 'tx-ivyed22', label: 'Butt M and others. Poison ivy dermatitis treatment patterns and utilization. West J Emerg Med 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9391006' },
  { id: 'tx-psosteroid22', label: 'Vincken NLA and others. Systemic glucocorticoid use and flares in psoriatic arthritis and psoriasis: a systematic review. Rheumatology 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9629346' },
  { id: 'tx-bchah', label: "Boston Children's Hospital primary care: Antihistamine dosing for allergies and hives", year: 2025, url: 'https://bchp.childrenshospital.org/node/778' },
  { id: 'tx-ritux26', label: 'US prescribing information: rituximab biosimilar (pemphigus vulgaris section)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761088s035lbl.pdf' },
  { id: 'tx-dupilabel', label: 'US prescribing information: Dupixent (dupilumab)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/761055s075lbl.pdf' },
  { id: 'tx-kdhe26', label: 'Kansas Department of Health: Plaque psoriasis agents, minimum label ages', year: 2026, url: 'https://www.kdhe.ks.gov/DocumentCenter/View/60031', note: 'state formulary table; some entries printed badly' },
  { id: 'tx-ped26', label: 'Pediatric approvals and label expansions in 2026. Dermatology Times', year: 2026, url: 'https://www.dermatologytimes.com/view/pediatric-pipeline-update-key-approvals-and-label-expansions-you-may-have-missed-in-2026', note: 'news report' },
  { id: 'tx-dt25', label: '2025 year in review: drug approvals. Dermatology Times', year: 2025, url: 'https://www.dermatologytimes.com/view/dermatology-times-2025-year-in-review-drug-approvals', note: 'news report' },
  { id: 'tx-ico26', label: 'Icotrokinra receives FDA approval for psoriasis. HCPLive, March 2026', year: 2026, url: 'https://www.hcplive.com/view/icotrokinra-receives-fda-approval-for-psoriasis', note: 'news report with trial results' },
  { id: 'tx-risa26', label: 'FDA approves risankizumab for pediatric plaque psoriasis. HCPLive, June 2026', year: 2026, url: 'https://www.hcplive.com/view/fda-approves-risankizumab-pediatric-plaque-psoriasis-psoriatic-arthritis', note: 'news report' },
  { id: 'tx-upavit26', label: 'FDA approves upadacitinib for nonsegmental vitiligo. Dermatology Times, November 2026', year: 2026, url: 'https://www.dermatologytimes.com/view/fda-approves-upadacitinib-first-systemic-option-nonsegmental-vitiligo', note: 'news report with trial results' },
  { id: 'tx-uparinvoq', label: 'DailyMed: Rinvoq (upadacitinib)', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=2966aec7-2ef0-923c-d8ff-fe1a957bf095' },
  { id: 'tx-bariaa26', label: 'FDA approves baricitinib for adolescents with severe alopecia areata. HCPLive, September 2026', year: 2026, url: 'https://www.hcplive.com/view/fda-approves-baricitinib-for-adolescents-with-severe-alopecia-areata', note: 'news report with trial results' },
  { id: 'tx-ritlelabel', label: 'US prescribing information: Litfulo (ritlecitinib)', year: 2026, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2026/215830s001lbl.pdf' },
  { id: 'tx-bimelabel', label: 'US prescribing information: Bimzelx (bimekizumab)', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/761151s005s006s007lbl.pdf' },
  { id: 'tx-humira', label: 'DailyMed: Humira (adalimumab)', year: 2025, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=608d4f0d-b19f-46d3-749a-7159aa5f933d' },
  { id: 'tx-deucralabel', label: 'DailyMed: Sotyktu (deucravacitinib)', year: 2026, url: 'https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=ff4d7258-5068-4cdf-9692-8cae04c3198e' },
  { id: 'tx-omalabel', label: 'US prescribing information: Xolair (omalizumab)', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/103976s5245lbl.pdf' },
  { id: 'tx-remi26', label: 'Monthly FDA review, October 2026 (remibrutinib in symptomatic dermographism). Dermatology Times', year: 2026, url: 'https://www.dermatologytimes.com/view/dermatology-times-monthly-fda-and-pipeline-review-october-2026', note: 'news report' },
  { id: 'tx-meinhardt08', label: 'Meinhardt M and others. Wavelength-dependent penetration depths of ultraviolet radiation in human skin. J Biomed Opt 2008', year: 2008, url: 'https://doi.org/10.1117/1.2957970', note: 'abstract' },
  { id: 'tx-kaidbey79', label: 'Kaidbey KH and others. Photoprotection by melanin: a comparison of black and Caucasian skin. J Am Acad Dermatol 1979', year: 1979, url: 'https://doi.org/10.1016/s0190-9622(79)70018-1', note: 'abstract' },
  { id: 'tx-aadsun', label: 'American Academy of Dermatology: Sunscreen facts', year: 2026, url: 'https://www.aad.org/media/stats-sunscreen' },
  { id: 'tx-aapsun', label: 'American Academy of Pediatrics, HealthyChildren: Sun safety', year: 2025, url: 'https://www.healthychildren.org/English/safety-prevention/at-play/Pages/Sun-Safety.aspx' },
  { id: 'tx-sed17', label: 'Lerche CM and others. UVR: sun, lamps, pigmentation and vitamin D. Photochem Photobiol Sci 2017', year: 2017, url: 'https://link.springer.com/content/pdf/10.1039/c6pp00277c.pdf' },
  { id: 'tx-castanedo14', label: 'Castanedo-Cazares JP and others. Near-visible light and UV photoprotection in the treatment of melasma. Photodermatol Photoimmunol Photomed 2014', year: 2014, url: 'https://doi.org/10.1111/phpp.12086', note: 'abstract' },
  { id: 'tx-tint25', label: 'Polena H and others. Visible light-protective tinted sunscreen compared with untinted sunscreen in melasma during summer. J Cosmet Dermatol 2025', year: 2025, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12475913/', note: 'run by the maker of the sunscreen' },
  { id: 'tx-spf12', label: 'Ou-Yang H and others. High-SPF sunscreens may provide UV protection above minimal recommended levels by compensating for lower application. J Am Acad Dermatol 2012', year: 2012, url: 'https://pubmed.ncbi.nlm.nih.gov/22463921/', note: 'abstract; industry study' },
  { id: 'tx-whouv', label: 'WHO fact sheet: Ultraviolet radiation', year: 2022, url: 'https://who.int/news-room/fact-sheets/detail/ultraviolet-radiation' },
  { id: 'tx-bom', label: 'Bureau of Meteorology Australia: Factors affecting UV exposure', year: 2025, url: 'https://www.bom.gov.au/resources/learn-and-explore/uv-knowledge-centre/factors-affecting-uv-exposure' },
  { id: 'tx-bemo26', label: 'FDA: Bemotrizinol added to the sunscreen monograph, June 2026', year: 2026, url: 'https://fda.gov/news-events/press-announcements/fda-expands-sunscreen-options-first-time-20-years' },
  { id: 'tx-boniol12', label: 'Boniol M and others. Cutaneous melanoma attributable to sunbed use. BMJ 2012', year: 2012, url: 'https://pubmed.ncbi.nlm.nih.gov/22833605/', note: 'abstract' },
  { id: 'tx-nbtable', label: 'Sidbury R and others. Guidelines of care for atopic dermatitis, section 3: phototherapy and systemic agents (narrowband UVB dosing table). J Am Acad Dermatol 2014', year: 2014, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4410179/table/T4' },
  { id: 'tx-aadnpfuv', label: 'Elmets CA and others. Joint AAD-NPF guidelines for psoriasis with phototherapy. J Am Acad Dermatol 2019', year: 2019, url: 'https://doi.org/10.1016/j.jaad.2019.04.042', note: 'abstract' },
  { id: 'tx-lite24', label: 'Gelfand JM and others. Home- or office-based phototherapy for psoriasis (LITE). NEJM Evid 2024', year: 2024, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11425190/' },
  { id: 'tx-ucsf16', label: 'Singh RK and others. The patient\'s guide to psoriasis treatment. Part 1: UVB phototherapy (UCSF protocol). Dermatol Ther 2016', year: 2016, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC4972735' },
  { id: 'tx-chi22', label: "Children's Health Ireland: Narrowband UVB administration guideline 2022", year: 2022, url: 'https://childrenshealthireland.ie/documents/1021/phototherapy-tl01-administration-guideline-2022.pdf' },
  { id: 'tx-xylolabel', label: 'US prescribing information: Xylocaine (lidocaine, with and without epinephrine)', year: 2024, url: 'https://www.accessdata.fda.gov/drugsatfda_docs/label/2024/006488s100lbl.pdf' },
  { id: 'tx-aafplido', label: 'Achar S, Kundu S. Principles of office anesthesia: part I. Infiltrative anesthesia. Am Fam Physician 2002', year: 2002, url: 'https://www.aafp.org/pubs/afp/issues/2002/0701/p91.html' },
  { id: 'tx-aafplac', label: 'Forsch RT and others. Laceration repair: a practical approach. Am Fam Physician 2017', year: 2017, url: 'https://www.aafp.org/pubs/afp/issues/2017/0515/p628.html' },
  { id: 'tx-emla', label: 'Lidocaine and prilocaine cream: pediatric maximum dose, area and time', year: 2025, url: 'https://drugs.com/dosage/lidocaine-prilocaine-topical.html' },
  { id: 'tx-aafpfusi', label: 'Zuber TJ. Fusiform excision. Am Fam Physician 2003', year: 2003, url: 'https://www.aafp.org/pubs/afp/issues/2003/0401/p1539.html' },
  { id: 'tx-cryo20', label: 'Clebak KT and others. Cutaneous cryosurgery for common skin conditions. Am Fam Physician 2020', year: 2020, url: 'https://www.aafp.org/pubs/afp/issues/2020/0401/p399.html' },
  { id: 'tx-facecutis', label: 'Facial anatomy for the dermatologist: nerves and danger zones. Cutis', year: 2013, url: 'https://cdn.mdedge.com/files/s3fs-public/Document/September-2017/CT092030000f.pdf' },
  { id: 'tx-facial22', label: 'Lam AQ and others. The anatomic landmark approach to extratemporal facial nerve repair in facial trauma. Cureus 2022', year: 2022, url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8976241' },
  { id: 'tx-abxderm', label: 'When is antibiotic prophylaxis required for dermatologic surgery? MDedge review of the 2008 AAD statement and 2017 AHA update', year: 2021, url: 'https://mdedge.com/content/when-antibiotic-prophylaxis-required-dermatologic-surgery' },
  { id: 'tx-bsds23', label: 'British Society for Dermatological Surgery: Antithrombotics and skin surgery guideline 2023', year: 2023, url: 'https://bsds.org.uk/wp-content/uploads/2023/08/BSDS-antithrombotics-and-skin-surgery-guideline-text-08.08.23.pdf' },
  { id: 'tx-keloid09', label: 'Juckett G, Hartman-Adams H. Management of keloids and hypertrophic scars. Am Fam Physician 2009', year: 2009, url: 'https://aafp.org/pubs/afp/issues/2009/0801/p253.html' },
  { id: 'tx-keloid24', label: 'Management of keloids and hypertrophic scars. Am Fam Physician 2024', year: 2024, url: 'https://www.aafp.org/pubs/afp/issues/2024/1200/keloids-hypertrophic-scars.html', note: 'abstract and recommendation table' },
  { id: 'tx-mott03', label: 'Mott KJ and others. Regional variation in wound contraction of Mohs defects healed by second intention. Dermatol Surg 2003', year: 2003, url: 'https://doi.org/10.1046/j.1524-4725.2003.29180.x', note: 'abstract' },
  { id: 'tx-second26', label: 'Secondary intention healing after skin cancer excision. Aust J Gen Pract 2026', year: 2026, url: 'https://www1.racgp.org.au/ajgp/2026/june/secondary-intention-healing-after-skin-cancer-exci' },
  { id: 'tx-abscess18', label: 'Antibiotics for uncomplicated skin abscesses after incision and drainage: BMJ rapid recommendation. Am Fam Physician 2018', year: 2018, url: 'https://www.aafp.org/pubs/afp/issues/2018/0901/p323.html' },
];

const Q = (topic: string, n: number, answer: number, src: string[], stem: string, choices: string[], why: string): Question => ({ id: `${topic}-${n}`, topic, stem, choices, answer, why, src });
const FC = (topic: string, rows: [string, string][]): Flashcard[] => rows.map(([front, back], i) => ({ id: `fc-${topic}-${i + 1}`, topic, front, back }));
const fact = (title: string, src: string[], body: string, extra: Partial<Fact> = {}): Fact => ({ title, body, src, ...extra });
/** Rotates the choices so that the right one has no fixed place. */
const spread = (c: CaseFile, n: number): CaseFile => ({ ...c, steps: c.steps.map((s, i) => { const k = (i * 2 + n) % s.choices.length; return { ...s, choices: [...s.choices.slice(k), ...s.choices.slice(0, k)] }; }) });
const spreadAll = (list: CaseFile[]) => list.map(spread);
/** One case step: prompt, choices ([text, feedback]; the first is right), optional data rows. */
const st = (prompt: string, choices: [string, string][], data?: { label: string; value: string; flag?: 'high' | 'low' }[]) => ({ prompt, ...(data ? { data } : {}), choices: choices.map(([text, feedback], i) => (i === 0 ? { text, correct: true, feedback } : { text, feedback })) });

const NOT_CONFIRMED: string[] = [
  'Fingertip units in children: the table of Long, Mills and Finlay 1998 is closed; the values come from an NHS leaflet that restates it. The split of its areas into smaller regions is ours.',
  'Tube sizes (15, 30, 45, 60, 80 and 454 g) are common US packs; not every drug comes in each.',
  'The absorption list (forearm 1%, face 7%, eyelids and genitals 30%) is DermNet teaching material that goes back to small studies of the 1960s. Australian Prescriber prints somewhat different figures.',
  'Topical steroid withdrawal: the 2025 NIH criteria are provisional, and the drug results come from a small open-label group.',
  'Pimecrolimus: read in an older repackaged label. The 10% body surface limit for ruxolitinib cream in vitiligo was not re-read this time.',
  'Drug approvals of 2025 and 2026 marked as news reports were not checked against the new label text. The adult hidradenitis approval of bimekizumab is not in the label version that was opened.',
  'Psoriasis label ages come from a state formulary table; two entries were misprinted and read by their pediatric doses.',
  'The prednisone schedule for poison ivy (full, half, quarter dose, one week each) is one common way to fill the 2 to 3 weeks that the source asks for.',
  'NUDT15 testing, folic acid with methotrexate at a fixed dose, Pneumocystis prophylaxis and lipid emulsion for anesthetic toxicity are common practice; no dose is given here because none was checked.',
  'Phototherapy: the list of who should not be treated is standard teaching; the opened sources state only the cyclosporine and protection rules.',
  'UV depth: only the order (longer waves go deeper) is sourced. The drawing has no scale, and the glass, cloud and tinted filter shares in it are teaching values.',
  'The CIE erythema curve is computed from the published standard formula, which was not opened.',
  'BAD phototherapy guideline 2022 was not read in full; the erythema rules come from a children\'s hospital protocol.',
  'Lidocaine under 3 years: the label gives no figure. Halving the ceiling follows the AAFP remark that infants reach toxic levels at about half the adult threshold.',
  'Biopsy site rules (blister edge, purpura under 48 hours, fat for a nodule) and small abscesses without packing are standard teaching, given here as pointers.',
  'Nerve paths are drawn as a scheme. They vary by a centimeter or more between people.',
];

/* ─────────────────────────── 1. topical corticosteroids ─────────────────────────── */
const TS = 'topical-steroids';
const T1: Topic = {
  id: TS, name: 'Topical corticosteroids', short: 'Topical TCS', pillar: 'basics', hue: 45, icon: 'Droplets',
  oneLiner: 'Right strength, right vehicle, enough grams, an end date. Most failures are too little cream, not too much.',
  bigIdeas: [
    'Seven classes, I strongest, VII mildest. Class depends on drug, strength AND vehicle.',
    'Site decides first: thin skin takes class VI or VII, trunk and limbs III to V, palms and soles I or II.',
    'One adult fingertip of cream is 0.5 g and covers two adult palms. Count fingertips, multiply, write the grams.',
    'Once a day works as well as twice for potent steroids. Treat until flat, then stop or go to two days a week.',
    'Thinning is uncommon in short courses (about 1% in trials) and comes mostly from the strongest class.',
    'Fear of steroids and vague words like "sparingly" cause more flares than the drug causes harm.',
  ],
  tools: ['ftu-planner', 'steroid-ladder', 'absorption-map'],
  facts: [
    fact('Words you need', ['tx-aafp21', 'tx-ftu', 'tx-sptcs'], '- Potency: how strongly a product narrows skin vessels (the blanching test), which tracks its power against inflammation.\n- Fingertip unit (FTU): cream squeezed from a 5 mm nozzle along the last bone of an adult index finger.\n- Occlusion: a cover, or a fold, that traps water and drives the drug in.\n- Proactive (weekend) therapy: two days a week on skin that has cleared.\n- Atrophy: thin, shiny skin with visible vessels. Striae: stretch marks, which do not go away.\n- Tachyphylaxis: a drug that works less with repeated use.'),
    fact('How they work', ['tx-sptcs'], 'The steroid enters the cell, binds its receptor and changes gene reading: fewer cytokines, fewer inflammatory cells, narrow vessels, slower cell division and less collagen. The first three are the treatment. The last two are the side effects.'),
    fact('The ladder', ['tx-msdpotency'], '- I: clobetasol 0.05%, halobetasol 0.05%, augmented betamethasone dipropionate 0.05% ointment.\n- II: fluocinonide 0.05%, desoximetasone 0.25%, mometasone 0.1% ointment.\n- III to V: triamcinolone 0.1%, mometasone 0.1% cream, fluticasone 0.05% cream, hydrocortisone butyrate 0.1%.\n- VI: desonide 0.05% cream, alclometasone 0.05%.\n- VII: hydrocortisone 1% and 2.5%.\nKnow one drug from each floor and you can treat nearly everything.'),
    fact('Percent does not mean potency', ['tx-msdpotency'], 'Clobetasol 0.05% is class I. Hydrocortisone 2.5%, fifty times the number, is class VII.\nThe vehicle moves the same molecule: triamcinolone 0.1% is class III or IV as ointment, IV as cream (some tables say VI) and V as lotion. Mometasone 0.1% is II as ointment and IV as cream.'),
    fact('Choose by site, then age, then disease', ['tx-aafp21', 'tx-clobelabel', 'tx-aaptx'], '- Eyelids, face, folds, diaper area: class VI or VII, in blocks of 1 to 2 weeks.\n- Trunk and limbs: class III to V.\n- Palms, soles, thick plaques: class I or II.\n- Infants: low potency. Mid potency on the body for a flare.\n- Class I is not for the face, groin or armpits, and not labeled under 12 years.'),
    fact('Skin is not one organ', ['tx-dncort', 'tx-stripped', 'tx-sptcs'], 'Share of hydrocortisone that goes through: forearm 1%, armpit 4%, face 7%, eyelids and genitals 30%, palm 0.1%, sole 0.05%.\nInflamed skin lets in 2 to 10 times more. With the horny layer taped off, 78 to 91% went in, against 1 to 2% through whole skin.', { varies: true }),
    fact('Fingertip units to grams', ['tx-ftuleaf', 'tx-ftu', 'tx-aafp21'], '1 FTU = 0.5 g from a man\'s finger, 0.4 g from a woman\'s. Adult, per application: face and neck 2.5, arm with hand 4, leg with foot 8, front of trunk 7, back with buttocks 7.\nAge 3 to 5 years: 1.5, 2, 3, 3 and 3.5. Age 3 to 6 months: 1, 1, 1.5, 1 and 1.5.\nExample: both arms and hands of an adult, twice a day for 2 weeks: 8 x 0.5 x 2 x 14 = 112 g.'),
    fact('How often, how long', ['tx-cochtcs22', 'tx-aafp21', 'tx-clobelabel'], '- Once a day is as good as twice for potent steroids (15 trials, odds ratio 0.97, 0.68 to 1.38).\n- Class I: 2 weeks and 50 g a week at most on the label (AAFP: up to 3 weeks).\n- Classes II to V: up to 12 weeks in adults, much less in children.\n- Stop when the skin is flat, not when it is no longer itchy. Color change on dark skin outlasts the disease and does not need more steroid.', { varies: true }),
    fact('Keep it clear: two days a week', ['tx-cochtcs22', 'tx-aadped26'], 'After clearing, a steroid on two days a week at the usual spots cut relapse from 58% to 25% (risk ratio 0.43, 0.32 to 0.57; 7 trials). No skin thinning was seen in those trials. The 2026 AAD pediatric guideline allows up to 3 times a week with a low to medium class.', { updated: 'AAD 2026' }),
    fact('Harm in the skin, with numbers', ['tx-cochtcs22', 'tx-aafp21', 'tx-nps'], 'Thinning in 26 of 2,266 trial patients (about 1%); 16 of the 26 were on a very potent steroid. Also: stretch marks, visible vessels, bruises, perioral dermatitis, acne, hair growth, tinea that spreads in disguise.\nPaler skin after treatment is usually the mark the eczema left, not the drug, and it fills in.'),
    fact('Harm inside', ['tx-hpa18', 'tx-nps', 'tx-clobelabel'], 'Children: adrenal suppression in 3.8% of 522 studied (6.6% on classes I and II, 3.1% on III to V, 2% on VI and VII), mostly laboratory findings. It has been described with 14 g of potent steroid a week in a child and 2 g of clobetasol a day in adults.\nThink of it when a large area is treated for weeks, under diapers or wraps, or when growth slows.'),
    fact('Topical steroid withdrawal', ['tx-tswmhra', 'tx-tswnih'], 'Burning more than itch, sheets of erythema (deep violet or gray-brown on dark skin), swelling, peeling, days to weeks after stopping long daily use, mostly potent steroids on face or genitals. Reported after a year or more in adults and after as little as 2 months in children. How often is unknown; severe cases look rare.\nIn 2025 NIH researchers proposed criteria and found excess NAD+ from mitochondrial complex I. Metformin or berberine helped most of a small open-label group. Prevent it: end dates, breaks, weekend therapy.', { updated: 'NIH 2025' }),
    fact('What to write', ['tx-aafp21', 'tx-tswmhra'], '- Drug, strength, vehicle: "triamcinolone 0.1% ointment".\n- Grams that match the area.\n- Where, how many fingertips, how often.\n- How many days, and what flat skin feels like.\n- What to do on day 1 of the next flare.\nLeave out "sparingly" and "as needed": families hear "dangerous". The mild one for the face gets its own tube and label.'),
  ],
  traps: [
    'Comparing percents. 2.5% hydrocortisone is far weaker than 0.05% clobetasol.',
    '15 g of cream for a child with eczema on both arms and legs. It lasts two days.',
    'Mometasone or clotrimazole-betamethasone in the diaper area: a potent steroid under plastic.',
    'Stopping at "less itchy". Raised skin is still inflamed; run your finger over it.',
    'Hydrocortisone 1% on the palms: it does not get in.',
    'More steroid for the pale or dark mark that is left when the eczema is gone.',
  ],
};
const Q1: Question[] = [
  Q(TS, 1, 3, ['tx-ftuleaf', 'tx-ftu'], 'A 4-year-old boy with dark brown skin has thick, scaly, gray-brown eczema over both arms including the hands. You choose triamcinolone 0.1% ointment once daily for 14 days. One arm with hand takes 2 fingertip units at his age. How much do you dispense?', ['7 g', '14 g', '60 g', '30 g', '112 g'], 'Two arms take 4 fingertips, 2 g a day, 28 g in 14 days: a 30 g tube. 14 g treats one arm only. 112 g is the adult amount twice a day, and 7 g is gone in four days, which is how undertreatment starts.'),
  Q(TS, 2, 1, ['tx-msdpotency'], 'Which product is the strongest?', ['Hydrocortisone 2.5% ointment', 'Clobetasol 0.05% foam', 'Triamcinolone 0.1% cream', 'Desonide 0.05% ointment', 'Mometasone 0.1% cream'], 'Clobetasol is class I whatever the percent. The percent only compares products of the same molecule. Mometasone and triamcinolone creams are class IV, desonide ointment V, hydrocortisone 2.5% VII.'),
  Q(TS, 3, 0, ['tx-dncort', 'tx-clobelabel', 'tx-aafp21'], 'A mother used her own clobetasol ointment on her 5-month-old\'s diaper rash for 4 weeks. The skin of the groin is now shiny with fine visible vessels. Why was the risk so high?', ['Thin skin, a fold and a diaper that seals it', 'Allergy to the ointment base in infancy', 'Class I steroids kill the normal skin flora', 'Infants cannot break steroids down in the liver', 'Clobetasol stains skin in the first year'], 'Genital skin lets in about 30 times as much as the forearm, and the diaper acts like plastic wrap. Clobetasol is not labeled under 12 years or for the groin. The other choices do not explain local thinning.'),
  Q(TS, 4, 2, ['tx-cochtcs22'], 'An 8-year-old girl clears with a potent steroid but flares every three weeks in the elbow creases. What lowers the relapse rate best with the least steroid?', ['Hydrocortisone 1% every day', 'The same steroid daily for 3 months', 'The steroid on two days each week', 'A stronger class at the next flare', 'Oral prednisone for 5 days'], 'Weekend therapy cut relapses from 58% to 25% with no thinning seen in the trials. Daily potent steroid for months invites atrophy, and oral prednisone brings rebound. A stronger class treats the flare and does nothing between flares.'),
  Q(TS, 5, 4, ['tx-tswmhra', 'tx-tswnih'], 'A 29-year-old woman with light brown skin used a potent steroid on her face every day for 2 years. Ten days after stopping, her face burns, is swollen and evenly dusky red, and peels. Itch is mild. Patch tests are negative. What is this most likely?', ['Flare of atopic dermatitis', 'Allergy to a sunscreen filter', 'Acute cutaneous lupus', 'Erysipelas of the face', 'Topical steroid withdrawal'], 'Burning over itch, sheet-like erythema and onset days to weeks after stopping long facial use fit withdrawal. An eczema flare itches first and is patchy. Erysipelas is one-sided with fever, and lupus spares the folds beside the nose.'),
  Q(TS, 6, 1, ['tx-hpa18'], 'Parents of a toddler refuse hydrocortisone 2.5% because "steroids shut down the glands". What do the pooled data in children show for classes VI and VII?', ['No case has ever been seen', 'Suppression in about 2 of 100', 'Suppression in about 20 of 100', 'Suppression only with occlusion', 'Suppression in half after 2 weeks'], 'The meta-analysis of 522 children found 2% with low potency, 3.1% with medium and 6.6% with high. Most were laboratory changes under heavy study use. "Never" is wrong too: say the small number and give an end date.'),
];
const F1 = FC(TS, [
  ['Fingertip unit (FTU)', 'Cream along the last segment of an adult index finger from a 5 mm nozzle: 0.5 g (man), 0.4 g (woman). Covers two adult palms, about 2% of adult skin.'],
  ['Three things that set potency class', 'Molecule, strength, vehicle.'],
  ['Class I examples', 'Clobetasol 0.05%, halobetasol 0.05%, augmented betamethasone dipropionate ointment.'],
  ['Clobetasol label limits', '2 weeks in a row, 50 g a week, not under 12 years, not on face, groin or armpits.'],
  ['Class for eyelids and diaper area', 'VI or VII, 1 to 2 weeks at a time.'],
  ['Absorption: forearm 1%. Face? Eyelids and genitals?', '7% and 30%.'],
  ['Weekend therapy', 'Steroid two days a week on cleared skin. Relapse 25% against 58%.'],
  ['Skin thinning in eczema trials', 'About 1% (26 of 2,266), most on very potent steroid.'],
  ['Topical steroid withdrawal', 'Burning, confluent erythema and peeling, days to weeks after stopping long daily use.'],
  ['Grams for one adult application to the whole leg and foot', '8 FTU, 4 g.'],
]);
const C1 = spreadAll([
  { id: `case-${TS}-1`, topic: TS, title: 'The cream that never works', setting: 'Pediatric clinic', src: ['tx-ftuleaf', 'tx-msdpotency', 'tx-aafp21', 'tx-cochtcs22', 'tx-aaptx'], takeaway: 'Before you call a steroid a failure, count the grams. Then match class to site and give an end date and a plan for the next flare.',
    steps: [
      st('A 5-year-old boy with dark brown skin has had "resistant eczema" for months. You see thick, gray-violet plaques with bumps at the hair follicles in both elbow and knee creases, and scratch marks. He uses hydrocortisone 1% cream. What do you ask first?', [
        ['How big is the tube, and how long does one last?', 'Right. A 28 g tube that lasted 3 months tells you the dose was homeopathic.'], ['Has he had blood tests for milk, egg, nut and wheat allergy?', 'Not for eczema that has never had adequate treatment.'], ['Is there a family history of psoriasis?', 'Useful later. It does not explain a treatment that never had a chance.']], [{ label: 'Affected skin', value: '8% of body surface', flag: 'high' }, { label: 'Tube used', value: '28 g in 3 months', flag: 'low' }, { label: 'Temperature', value: '36.7 °C' }]),
      st('One small tube in three months. The plaques are thick and on limbs. Which product now?', [
        ['Triamcinolone 0.1% ointment once daily', 'Yes: mid class for limbs, an ointment for thick dry skin.'], ['Clobetasol 0.05% ointment twice daily for a week', 'Class I is not labeled under 12 and not needed here.'], ['Hydrocortisone 2.5% cream twice daily', 'Still class VII. The percent went up, the class did not.']]),
      st('You estimate 6 fingertips for all patches, once a day for 10 days. How much do you write?', [
        ['30 g', 'Right: 6 x 0.5 g x 10 = 30 g.'], ['15 g', 'That covers 5 days.'], ['60 g', 'Double the need for this course; fine only if you plan for the next flare in writing.']]),
      st('Ten days later the skin is flat and soft, but pale patches remain. The father thinks the steroid bleached him. What do you say?', [
        ['The eczema left it; color returns', 'Right. Post-inflammatory change is common and most visible on dark skin. Flat skin means the steroid can stop.'], ['Yes, stop all steroids from now on', 'This teaches the fear that caused the first failure.'], ['Keep the triamcinolone going until the color is even', 'Steroid does not bring pigment back, and it thins normal skin.']]),
      st('He flares in the same creases every month. What is the plan between flares?', [
        ['Moisturizer daily, triamcinolone two days a week there', 'Yes. Two days a week on the usual spots more than halves relapse.'], ['Moisturizer alone and wait for the flare', 'That is what he has now.'], ['Triamcinolone on the creases every single day, all year round', 'Too much, with no added benefit shown.']]),
    ] },
  { id: `case-${TS}-2`, topic: TS, title: 'Burning after two good years', setting: 'Dermatology clinic', src: ['tx-tswmhra', 'tx-tswnih', 'tx-taclabel', 'tx-aafp21'], takeaway: 'Daily potent steroid on the face without an end date ends badly. Burning over itch, sheets of erythema and timing after stopping make the diagnosis.',
    steps: [
      st('A 34-year-old woman with light skin used mometasone 0.1% ointment on her face every morning for 2 years "as a primer". She stopped 9 days ago. Her face is swollen, bright red in sheets, hot and flaking. What symptom do you ask about?', [
        ['Whether it burns more than it itches', 'Right. Burning leads in withdrawal; itch leads in eczema.'], ['Whether it gets worse after dairy, gluten or sugar', 'Food does not explain a rebound after stopping a steroid.'], ['Whether the nails have changed', 'That would help in psoriasis, not here.']], [{ label: 'Temperature', value: '36.9 °C' }, { label: 'Borders', value: 'both cheeks, chin, eyelids; no sharp edge' }]),
      st('It burns; she sleeps with an ice pack. Which other diagnosis must you still test for?', [
        ['Allergic contact dermatitis, by patch test', 'Yes. Allergy to a cream or to the steroid itself looks alike and can sit on top.'], ['Scabies, by skin scraping', 'Scabies in adults spares the face.'], ['Pemphigus, by a blood test for desmoglein antibodies', 'No blisters or mouth erosions.']]),
      st('She begs for "one more tube". What do you offer?', [
        ['No potent steroid; tacrolimus ointment and close follow-up', 'Reasonable: it does not thin skin. Warn that it burns for the first days. Cool compresses and plain petrolatum help.'], ['Clobetasol for 2 weeks to break the cycle, then nothing more', 'It would calm the skin and reset the clock.'], ['Mometasone twice daily until clear', 'The same trap, faster.']]),
      st('How do you explain what is known about this condition?', [
        ['Real, frequency unknown, criteria are provisional', 'Correct. NIH proposed criteria in 2025 and tested metformin and berberine in a small open-label group.'], ['It is anxiety about steroids', 'Dismissal drives people to stop all care.'], ['It happens to most people who use a steroid cream for eczema', 'Severe reactions look rare; most users never have one.']]),
    ] },
]);

/* ─────────────────────────── 2. vehicles, emollients, other topicals ─────────────────────────── */
const TO = 'topical-others';
const T2: Topic = {
  id: TO, name: 'Vehicles, emollients and other topicals', short: 'Vehicles', pillar: 'basics', hue: 60, icon: 'Hand',
  oneLiner: 'The base is half the treatment. Match it to the skin, give enough of it, and know what to use when a steroid is the wrong tool.',
  bigIdeas: [
    'Dry skin wants oil, wet skin wants water, hair wants something that runs.',
    'Ointment needs no preservative and stings least. That makes it the first choice for infants and sore skin.',
    'Emollient by the pound: a child with eczema uses 250 to 500 g a week.',
    'Non-steroids earn their place on eyelids, face and folds, and for months of use.',
    'Read the age on the label: crisaborole from 3 months, most others from 2 years.',
    'Newborn skin lets things in. Ask what every cream, antiseptic and home remedy would do in the blood.',
  ],
  tools: ['vehicle-lab', 'nonsteroid-picker', 'bleach-bath'],
  facts: [
    fact('Words you need', ['tx-dnvehicle', 'tx-vehicle23'], '- Vehicle: everything in the tube except the drug.\n- Ointment: mostly oil, little or no water.\n- Cream: oil and water held together by an emulsifier.\n- Lotion: a thin, pourable version.\n- Gel: water or alcohol in a polymer net, no oil.\n- Paste: a base packed with powder.\n- Emollient: any product that softens and moisturizes. Occlusive (petrolatum) seals, humectant (glycerin, urea) draws water in.\n- Keratolytic: loosens scale (salicylic acid, urea).'),
    fact('Oil and water', ['tx-dnvehicle', 'tx-vehicle23'], 'Ointment is about 80% oil, cream about half and half. More oil means more seal, more drug through the skin and more grease on the shirt. More water means easier spreading, faster drying, a preservative, and a sting on raw skin.'),
    fact('Match the base to the skin', ['tx-dnvehicle', 'tx-aafp21'], '- Dry, scaly, thick, palms and soles: ointment.\n- Weeping: wet soaks and cream; no ointment on a leaking patch.\n- Folds: cream. Ointment macerates.\n- Scalp and hair: solution, foam, gel, oil or shampoo. In tightly coiled or braided hair ask about the wash routine first: an oil or ointment along the part lines may suit better than an alcohol solution.\n- Diaper area: zinc oxide paste.\n- Face by day: cream or lotion.'),
    fact('Emollients: how much, which one', ['tx-niceemol', 'tx-aaptx'], 'Children with eczema: 250 to 500 g a week (NICE), every day, also when the skin is clear. A 60 g tube lasts a day or two.\nTrials do not crown a best type: the best is the one the family will use. Fragrance-free, thick, in a tub with a spoon or a pump so fingers stay out. Paraffin-soaked cloth burns fast: no smoking, no open flame.', { varies: true }),
    fact('Bath, then seal; wet wraps', ['tx-aaptx'], 'Short and lukewarm, little soap, pat dry, moisturize at once. Bath oils add nothing ([[ad-treatment]]).\nWet wrap for a bad flare: steroid of low or mid class, moisturizer, a damp layer, a dry layer, for hours up to a day, for some days. The wrap is an occlusion: count the steroid class one rung higher and do not use it over infected skin.'),
    fact('Bleach baths, honestly', ['tx-bleach17', 'tx-bakaa22', 'tx-aaptx', 'tx-aaaaibleach'], 'Half a cup (120 mL) of 6% household bleach in a full 40-gallon tub gives about 0.005%. Soak 5 to 10 minutes, twice a week.\nTen small trials (307 people): scores halved in 32% with bleach and 22% without. An earlier pooled analysis found water alone about as good. Use it for moderate to severe eczema with infections. With 8.25% bleach use a third less.', { varies: true }),
    fact('Calcineurin inhibitors', ['tx-taclabel', 'tx-pimelabel', 'tx-apples'], 'They block T-cell activation and do not thin skin: good for eyelids, face, folds.\n- Tacrolimus 0.03%: age 2 to 15. 0.1%: from 16. Pimecrolimus 1%: from 2, mild to moderate disease.\n- Burning in the first days (43% of children, 58% of adults on 0.1%), for about 15 minutes. Start on calm skin, keep the tube in the fridge.\n- Boxed warning on rare cancers. In APPLES, 7,954 children followed for 44,629 person-years had 6 cancers, as many as expected (ratio 1.01, 0.37 to 2.20), and no lymphoma.\n- Not in Netherton syndrome or erythroderma: blood levels climb.'),
    fact('PDE4, AhR and JAK creams', ['tx-crisalabel', 'tx-roflabel', 'tx-rof26', 'tx-roffoam', 'tx-taplabel', 'tx-ruxlabel', 'tx-delgolabel', 'tx-delgoteen'], '- Crisaborole 2%: eczema from 3 months, twice daily; may sting.\n- Roflumilast: 0.05% for eczema at 2 to 5 years, 0.15% from 6, 0.3% cream for psoriasis from 2, 0.3% foam for seborrheic dermatitis from 9 and psoriasis from 12. Once daily. Not in moderate or severe liver disease.\n- Tapinarof 1%: eczema from 2, psoriasis in adults, once daily.\n- Ruxolitinib 1.5%: eczema from 2 (up to 20% of the skin), vitiligo from 12. Boxed warning. 60 g a week at most from 12 years, 60 g per 2 weeks under 12.\n- Delgocitinib 2%: hand eczema, adults 2025, from 12 in December 2026.', { updated: 'FDA 2025-2026' }),
    fact('Other shelves, one line each', ['tx-salicylic', 'tx-aadped26'], '- Retinoids and benzoyl peroxide: [[acne-care]]. Benzoyl peroxide bleaches towels, not skin.\n- Vitamin D creams (calcipotriene): psoriasis partner for a steroid, [[psoriasis-care]].\n- Azoles and terbinafine: [[tinea]] and [[yeast]].\n- Permethrin and ivermectin: [[infestations]].\n- Mupirocin: small impetigo, [[impetigo-ssss]]. Antibiotic creams have no place on eczema that is not infected (AAD 2026 advises against).'),
    fact('Salicylic acid and small bodies', ['tx-salicylic'], 'The 6% label rules it out under 2 years and asks for a small area and close watch under 12. Absorbed salicylate causes vomiting, ringing ears, fast deep breathing and confusion. A child with ichthyosis covered in salicylic acid is a poisoning, not a skin treatment. Urea in high strength stings and is also absorbed.'),
    fact('Antibiotic ointment: more allergy than help', ['tx-smack96'], 'After 1,249 clean skin surgery wounds: infection in 2.0% with petrolatum and 0.9% with bacitracin (difference -0.4 to 2.7%, not significant). Contact allergy came only with bacitracin. Neomycin and bacitracin are among the common allergens; a rash that spreads out from a healing wound is allergy until proven otherwise ([[contact-dermatitis]]).'),
    fact('What not to put on a newborn', ['tx-pretermtop', 'tx-salicylic', 'tx-emla'], '- Povidone-iodine on wide or repeated areas: iodine shuts down the thyroid, worst in preterm babies.\n- Alcohol: burns and blood levels in preterm skin, which has no real barrier before 32 to 34 weeks.\n- Hexachlorophene: brain damage; gone since the 1970s.\n- Lidocaine-prilocaine: not under 37 weeks of gestation; 1 g for 1 hour at most in the first 3 months.\n- Salicylic acid, camphor, boric acid, benzocaine: no.\nMore in [[newborn-transient]].'),
  ],
  traps: [
    'Ointment in the groin or on a weeping patch.',
    'A cream on a sore infant cheek, then blaming the drug for the sting.',
    'Writing "moisturize well" and dispensing 50 g.',
    'Tacrolimus without the warning that it burns for three days. The tube goes in the bin.',
    'Neomycin ointment for a wound that itches.',
    'Doubling the bleach because "the last bath did nothing".',
  ],
};
const Q2: Question[] = [
  Q(TO, 1, 2, ['tx-dnvehicle'], 'A 7-month-old with light skin has cracked, sore, dry eczema on both cheeks. Every cream makes her scream. Which base do you choose?', ['Alcohol gel', 'Foam', 'Ointment', 'Lotion', 'Solution'], 'Ointment has almost no water, needs no preservative and stings least on broken skin. Creams and lotions carry water, emulsifiers and preservatives. Gels, foams and solutions often hold alcohol.'),
  Q(TO, 2, 0, ['tx-bleach17', 'tx-aaptx'], 'A father wants to give a bleach bath in a full 40-gallon tub with 6% household bleach. How much does he add?', ['Half a cup', 'Half a teaspoon', 'Two cups', 'One capful for each year of age', 'A quart'], 'Half a cup, 120 mL, gives about 0.005%. Two cups or a quart would be 4 to 8 times too strong and burn. Half a teaspoon is the amount for each gallon of a baby tub.'),
  Q(TO, 3, 4, ['tx-crisalabel', 'tx-taclabel', 'tx-ruxlabel'], 'A 9-month-old has mild eczema on the eyelids and her parents want a non-steroid. Which one is labeled for her age?', ['Tacrolimus 0.03%', 'Ruxolitinib 1.5%', 'Pimecrolimus 1%', 'Tapinarof 1%', 'Crisaborole 2%'], 'Crisaborole is labeled from 3 months. The other four start at 2 years for eczema. Hydrocortisone in short bursts stays the usual first step.'),
  Q(TO, 4, 1, ['tx-apples', 'tx-taclabel'], 'A 6-year-old boy with dark skin needs tacrolimus 0.03% for lichenified eyelid eczema. His mother has read the boxed warning. What did the 10-year registry of nearly 8,000 children find?', ['Twice the expected lymphomas', 'As many cancers as expected and no lymphoma', 'More skin cancer only', 'It was stopped early for harm', 'No cancer of any kind'], 'APPLES counted 6 cancers in 44,629 person-years, a ratio of 1.01 with a wide interval (0.37 to 2.20), and no lymphoma. "No cancer of any kind" is untrue. The label still asks for short, broken courses.'),
  Q(TO, 5, 3, ['tx-smack96'], 'Six days after a mole was removed, a woman has an itchy, weeping, square rash exactly where she put triple antibiotic ointment and tape. No pain, no pus. What next?', ['Oral cephalexin', 'More ointment, three times a day', 'Open the wound and pack it', 'Stop the ointment; plain petrolatum and a mid-class steroid', 'Swab and wait'], 'Itch without pain, in the shape of what touched the skin, is contact allergy, usually to neomycin or bacitracin. Infection hurts and drains pus. Petrolatum protects clean wounds without the allergy.'),
  Q(TO, 6, 2, ['tx-salicylic'], 'A 15-month-old with lamellar scale was rubbed from neck to feet with 6% salicylic acid cream for 5 days. He vomits and breathes fast and deep. What do you do first?', ['Give an antiemetic and review tomorrow', 'Switch to 12% ammonium lactate', 'Wash it off, measure salicylate and blood gas', 'Start oral antibiotics for sepsis alone', 'Reassure: topical drugs stay in the skin'], 'Fast, deep breathing and vomiting after wide salicylic acid use is salicylate poisoning until the level says no. The label rules the drug out under 2 years. Waiting a day risks acidosis and seizures.'),
];
const F2 = FC(TO, [
  ['Ointment against cream: oil content', 'About 80% against about 50%.'],
  ['Why does a cream need a preservative?', 'Water lets microbes grow.'],
  ['Best base for the scalp', 'Solution, foam, gel, oil or shampoo.'],
  ['Emollient for a child with eczema, per week', '250 to 500 g.'],
  ['Bleach bath recipe', 'Half a cup (120 mL) of 6% bleach in a full 40-gallon tub: 0.005%, 5 to 10 minutes, twice a week.'],
  ['Tacrolimus strengths by age', '0.03% from 2 years, 0.1% from 16.'],
  ['Youngest label among non-steroid creams for eczema', 'Crisaborole, 3 months.'],
  ['Ruxolitinib cream ceiling', '60 g a week from 12 years; 60 g in 2 weeks at 2 to 11 years; up to 20% of the skin.'],
  ['Salicylic acid 6% and age', 'Not under 2 years. Small areas under 12.'],
  ['Povidone-iodine on a preterm baby', 'Absorbed iodine causes hypothyroidism.'],
]);
const C2 = spreadAll([
  { id: `case-${TO}-1`, topic: TO, title: 'Three years old, eyelids', setting: 'Family medicine', src: ['tx-taclabel', 'tx-apples', 'tx-crisalabel', 'tx-niceemol'], takeaway: 'On eyelids and for months, a non-steroid is the better tool. Warn about the burn, give the real cancer numbers, and prescribe emollient in half-kilos.',
    steps: [
      st('A 3-year-old girl with brown skin has had thickened, darker, itchy upper eyelids for 5 months. Hydrocortisone 2.5% clears them for a week each time, and she has used it on about half of all days. What is the main concern with going on like this?', [
        ['Thin skin, and pressure in the eye', 'Right. Months of steroid on lids can thin them and raise eye pressure.'], ['Bleaching of the lashes', 'Not a known problem.'], ['The drug will stop working after a few months', 'Trials show little true loss of effect. The issue is safety on this site.']]),
      st('You want to change. Which choice fits her age, site and time frame?', [
        ['Tacrolimus 0.03% ointment', 'Yes: labeled from 2 years, does not thin skin.'], ['Tacrolimus 0.1% ointment', 'Labeled from 16.'], ['Clobetasol for 3 days', 'Class I has no place on an eyelid.']]),
      st('What must you tell the family before the first dose?', [
        ['It can burn for some days, then settles', 'Right: 43% of children in the trials, usually for minutes.'], ['It bleaches skin like a steroid', 'It does neither.'], ['It must be used every day for good, even on clear skin', 'The label asks for short, repeated courses.']]),
      st('The grandmother asks about cancer. Which answer is honest?', [
        ['The box is a caution; 8,000 children had no excess', 'Yes. Six cancers, as many as expected, no lymphoma. The interval is wide, so we still use breaks.'], ['There is no warning on it', 'There is, and she has read it.'], ['Yes, it causes lymphoma, so only use it if nothing else works', 'That would leave her with months of steroid.']]),
      st('She also has dry skin all over. The tube of moisturizer is 60 g. How much does she need each week?', [
        ['About 250 g or more', 'Yes, 250 to 500 g a week. Order tubs.'], ['About 60 g', 'That is one day.'], ['Only what covers the patches', 'The barrier is weak everywhere.']]),
    ] },
  { id: `case-${TO}-2`, topic: TO, title: 'A yeast shampoo and a sore head', setting: 'Internal medicine clinic', src: ['tx-dnvehicle', 'tx-aafp21', 'tx-roffoam'], takeaway: 'Ask about hair before you prescribe for the scalp. The right molecule in the wrong base is not used.',
    steps: [
      st('A 41-year-old Black woman with tightly coiled, braided hair has an itchy scalp with greasy scale and paler, slightly scaly petal-shaped patches at the hairline. She washes every 2 weeks. She was given ketoconazole shampoo "daily". Why has it failed?', [
        ['Daily washing does not fit her hair, so she stopped', 'Right. It dries and breaks coiled hair. She tells you so when you ask.'], ['Yeast in dark skin is resistant', 'It is not.'], ['The diagnosis was wrong from the start: it must be psoriasis', 'Petal-shaped pale patches at the hairline fit seborrheic dermatitis.']]),
      st('Which schedule would she follow?', [
        ['Antifungal shampoo on wash day, left on 5 minutes', 'Yes, on the scalp, not the lengths, with her usual conditioner after.'], ['Shampoo every morning', 'The plan that failed.'], ['No washing at all until the scale and the itch have cleared', 'Scale and yeast build up.']]),
      st('She needs something for the itch between washes. Which base do you ask her about?', [
        ['An oil or ointment along the part lines', 'Good: it fits braids and dryness. Some prefer foam; ask.'], ['An alcohol solution, morning and night', 'It stings and dries. Few would keep using it.'], ['A thick paste', 'It cannot be washed out.']]),
      st('She asks for a treatment without steroid or fat. She is an adult with normal liver tests. What fits?', [
        ['Roflumilast 0.3% foam once daily', 'Labeled for seborrheic dermatitis from 9 years, on scalp and face.'], ['Delgocitinib cream', 'For hand eczema.'], ['Salicylic acid 6% to the whole scalp', 'A keratolytic for thick scale, not a body treatment.']], [{ label: 'ALT', value: '18 U/L' }, { label: 'HIV test', value: 'negative' }]),
    ] },
]);

/* ─────────────────────────── 3. systemic drugs ─────────────────────────── */
const SD = 'systemic-drugs';
const T3: Topic = {
  id: SD, name: 'Systemic drugs and biologics', short: 'Systemics', pillar: 'basics', hue: 265, icon: 'Pill',
  oneLiner: 'Know the arrow a drug cuts, what to test before the first dose, and which sign means stop.',
  bigIdeas: [
    'Old drugs quiet the whole immune system. New ones cut one arrow, so they need fewer blood tests and have odder side effects.',
    'IL-4 and IL-13: eczema. IL-23 and IL-17: psoriasis. IL-17 and TNF: hidradenitis. IgE and histamine: urticaria. B cells: pemphigus. Interferon and JAK: alopecia areata and vitiligo.',
    'Before any of them: TB, hepatitis, vaccines, pregnancy plans, other drugs.',
    'Live vaccines come before the drug, not during it.',
    'Oral steroids are a bridge for weeks. They need an exit drug, not a refill.',
    'Three drugs must never meet a pregnancy: methotrexate, mycophenolate, retinoids.',
  ],
  tools: ['target-map', 'monitor-planner', 'prednisone-taper'],
  facts: [
    fact('Words you need', ['tx-kdhe26', 'tx-cdcvac', 'tx-taper24'], '- Biologic: a protein made by cells, mostly antibodies (-mab), given by injection.\n- Biosimilar: a copy of a biologic, close enough to be used the same way.\n- JAK inhibitor: a tablet or cream that blocks the switch inside the cell that many cytokines share. TYK2 is one member of the family.\n- Steroid-sparing: a drug added so the steroid can go.\n- Immunosuppressive dose of prednisone: 20 mg a day or 2 mg/kg, for 14 days or more.\n- Boxed warning: the strongest caution on a US label. It asks for a talk, not for a no.'),
    fact('Antihistamines: for hives, not for eczema', ['tx-bchah', 'tx-jtf'], 'H1 blockers stop histamine at the nerve and vessel. The itch of eczema runs on other signals.\n- Cetirizine once daily: 2.5 mg at 6 to 23 months, 2.5 to 5 mg at 2 to 5 years, 5 to 10 mg at 6 to 11, 10 mg from 12.\n- Loratadine: 5 mg at 2 to 5 years, 10 mg from 6.\n- Fexofenadine: 15 mg twice daily at 6 months to 2 years, 30 mg twice daily at 2 to 11, 180 mg daily from 12.\nUp to four times the dose in urticaria: [[urticaria]].'),
    fact('Oral steroids: when and when not', ['tx-ivyed22', 'tx-jtf', 'tx-psosteroid22'], 'Yes: wide poison ivy, severe drug reactions, blistering disease, vasculitis with organ damage.\nNo: eczema (rebound), psoriasis as a treatment.\nPoison ivy needs 2 to 3 weeks. In emergency care 86% of courses ran 13 days or less, and short ones had more return visits (odds ratio 1.30, 1.17 to 1.44).\nThe old scare that steroids set off pustular psoriasis is weak: flares were 0 to 1.4% in cohorts, none pustular in the largest.', { updated: '2022 review' }),
    fact('Tapering and the adrenals', ['tx-taper24'], 'Under 3 to 4 weeks: stop from any dose.\nLonger: over 40 mg cut 5 to 10 mg a week; 20 to 40 mg cut 5 mg a week; 10 to 20 mg cut 2.5 mg every 1 to 4 weeks; under 10 mg cut 1 mg every 1 to 4 weeks, down to 4 to 6 mg.\nMorning cortisol over 10 µg/dL (300 nmol/L): recovered. 5 to 10: wait and repeat. Under 5: stay on.\nFever, surgery or vomiting in the meantime: stress dose.', { updated: 'ESE and Endocrine Society 2024' }),
    fact('Methotrexate', ['tx-aadnpf20'], 'Once a WEEK, with folic acid. Daily dosing by mistake kills.\n- Before: CBC, creatinine, liver panel, hepatitis B and C, TB by risk, a fibrosis score (FIB-4), alcohol.\n- During: labs after each dose rise, then every 3 to 6 months. At 3.5 to 4 g in all: fibrosis check.\n- Weak kidneys: avoid, or a test dose with a CBC after 5 to 7 days.\n- Pregnancy: absolute no; stop 3 months before, women and men.\n- Mouth sores, fever, dry cough: stop and test.'),
    fact('Cyclosporine', ['tx-aadnpf20'], 'The fastest classic drug: weeks. A bridge for erythrodermic or pustular psoriasis and severe eczema.\n- Blood pressure weekly, creatinine every 2 weeks for 3 months, then monthly; potassium, magnesium, uric acid, lipids monthly.\n- Creatinine over 25% above baseline: cut the dose. Pressure high twice: cut, or add a calcium channel blocker. No answer: stop.\n- Not after PUVA: skin cancer. Gums and hair grow.'),
    fact('Azathioprine and mycophenolate', ['tx-azasps', 'tx-mmflabel'], 'Azathioprine: test TPMT first. Absent: do not give it. Low: about 1 mg/kg. Normal: about 2 mg/kg. Allopurinol blocks its breakdown and wipes out the marrow. Skin cancer risk: sun protection for life.\nMycophenolate: birth defects in 23 to 27% and early loss in 45 to 49% of exposed pregnancies. Pregnancy test before and 8 to 10 days later, contraception until 6 weeks after. CBC weekly for a month, twice a month to month 3, monthly to a year.'),
    fact('Dapsone and hydroxychloroquine', ['tx-dapsone24', 'tx-hcq21'], 'Dapsone, for neutrophil disease and IgA blistering: G6PD first; 50 to 100 mg a day in adults, 2 mg/kg under 10 years. CBC every 1 to 2 weeks for a month, monthly to 6 months, then twice a year. Hypersensitivity syndrome in 0.5 to 3%, up to 6 months in. Blue-gray skin with a gap between the pulse oximeter and the blood gas is methemoglobin.\nHydroxychloroquine, for lupus: 5 mg/kg of real weight a day at most. Eye baseline in the first months, yearly from year 5. Risk under 2% in the first 10 years.'),
    fact('Retinoids', ['tx-aadnpf20'], 'Acitretin, for pustular psoriasis and scaling disorders, does not suppress immunity. Lipids and liver panel monthly for 3 months, then every 3 months. No pregnancy during and for 3 years after. Isotretinoin and its US pregnancy program: [[acne-care]].'),
    fact('JAK inhibitors', ['tx-ritlelabel', 'tx-uparinvoq', 'tx-upavit26', 'tx-bariaa26', 'tx-aadped26'], 'Itch drops within days because one switch serves many cytokines.\n- Eczema from 12: upadacitinib, abrocitinib. Alopecia areata from 12: ritlecitinib, baricitinib (since September 2026). Vitiligo from 12: upadacitinib (November 2026).\n- Boxed warning still stands: serious infection, death, cancer, heart attack and stroke, clots. It comes from older rheumatoid patients on tofacitinib; weigh age, smoking, clots.\n- Before: TB, hepatitis, CBC, lipids, shingles vaccine. Counts at 4 weeks, lipids at 12.\nDeucravacitinib (TYK2, psoriasis, adults) has no box.', { updated: 'FDA 2026' }),
    fact('Biologics by arrow, with the youngest label', ['tx-kdhe26', 'tx-dupilabel', 'tx-ped26', 'tx-aadped26', 'tx-humira', 'tx-ico26', 'tx-omalabel', 'tx-ritux26', 'tx-dt25'], '- IL-4/13: dupilumab, eczema 6 months, urticaria 2 years, pemphigoid adults. IL-13: lebrikizumab, tralokinumab 12. IL-31: nemolizumab 12.\n- TNF: etanercept, psoriasis 4. Adalimumab, hidradenitis 12.\n- IL-12/23: ustekinumab 6. IL-23: guselkumab 6 (40 kg), risankizumab 6; icotrokinra, a tablet, 12.\n- IL-17: secukinumab 6 (hidradenitis 12), ixekizumab 6, bimekizumab adults.\n- IgE: omalizumab, urticaria 12. BTK: remibrutinib, adults.\n- CD20: rituximab, pemphigus, adults.', { updated: 'FDA 2025-2026' }),
    fact('The harm that gives the drug away', ['tx-dupilabel', 'tx-bimelabel', 'tx-humira', 'tx-omalabel', 'tx-ritux26'], '- Dupilumab: red, gritty eyes.\n- IL-17 blockers: thrush (oral candida in 9% on bimekizumab) and new bowel inflammation.\n- TNF blockers: TB, and psoriasis they cause themselves.\n- Omalizumab: anaphylaxis, at the first dose or after a year.\n- Rituximab: hepatitis B, up to 24 months after the last dose. Test HBsAg AND anti-HBc.\n- JAK inhibitors: shingles, acne, clots.'),
    fact('Vaccines', ['tx-cdcvac', 'tx-dupilabel'], '- All vaccines at least 2 weeks before the drug if you can.\n- Live (MMR, varicella, nasal flu, rotavirus, yellow fever): not during; 3 months after most drugs, 1 month after high-dose prednisone, 6 months after rituximab.\n- Topical steroids and prednisone courses under 14 days are no bar.\n- Inactivated vaccines: give them any time; the response may be weaker.\nA 9-month-old who will start dupilumab: plan MMR and varicella first with the pediatrician. Schedules: https://prevention-pro-mocha.vercel.app.'),
  ],
  traps: [
    'Methotrexate "one tablet daily".',
    'A 6-day steroid pack for poison ivy.',
    'Rituximab with only HBsAg checked: anti-HBc finds the silent carrier.',
    'Azathioprine for a man on allopurinol.',
    'Live vaccine in week 3 of prednisone 40 mg.',
    'Hydroxychloroquine 400 mg for everyone. At 55 kg that is over 7 mg/kg.',
  ],
};
const Q3: Question[] = [
  Q(SD, 1, 1, ['tx-ritux26'], 'A 48-year-old man with brown skin has pemphigus vulgaris with mouth and trunk erosions. You plan rituximab. HBsAg is negative. What else must be back before the first infusion?', ['Serum IgE', 'Anti-HBc', 'TPMT activity', 'Fasting triglycerides', 'G6PD'], 'Anti-HBc finds past or silent hepatitis B, which rituximab can wake up to 24 months later with fatal hepatitis. TPMT is for azathioprine, G6PD for dapsone, triglycerides for acitretin.'),
  Q(SD, 2, 3, ['tx-ivyed22'], 'A 26-year-old landscaper finished a 6-day methylprednisolone pack for poison ivy on arms, face and trunk. He was better on day 4. On day 9 the rash is back everywhere. What went wrong?', ['He is allergic to the steroid', 'The rash is infected', 'He was exposed again', 'The course was too short and too small', 'It was never poison ivy'], 'The allergic reaction runs 2 to 3 weeks. The pack equals 105 mg of prednisone in all and ends on day 6. Give a full 2 to 3 week course. New exposure is possible, but return a few days after a short pack is the classic story.'),
  Q(SD, 3, 0, ['tx-aadnpf20'], 'A 33-year-old woman on methotrexate 15 mg weekly for psoriasis wants a baby. What do you advise?', ['Stop, and wait 3 months', 'Stop when the test is positive', 'Halve the dose and add folate', 'Switch to acitretin now', 'Continue; the dose is low'], 'Methotrexate causes loss and malformation at any dose, and the guideline asks for 3 months off for women and men. Acitretin is worse: 3 years. Stopping at a positive test is too late for the embryo.'),
  Q(SD, 4, 4, ['tx-aadped26', 'tx-dupilabel'], 'A 15-year-old girl with dark skin and severe eczema starts an injection. Ten weeks later the skin is much better, but both eyes are red, gritty and watery. Which drug is it?', ['Nemolizumab', 'Omalizumab', 'Methotrexate', 'Ustekinumab', 'Dupilumab'], 'Conjunctivitis is the signature of IL-4/13 blockade in eczema. Treat it with drops, ask an eye doctor if pain or blurred vision appears, and usually go on. The others do not carry this pattern.'),
  Q(SD, 5, 2, ['tx-taper24', 'tx-cdcvac'], 'A 60-year-old man took prednisone 40 mg for 12 days for a severe drug rash. He is well. How do you stop?', ['Cut 5 mg every week', 'Test morning cortisol first', 'Stop now, without a taper', 'Go to 5 mg for a month', 'Switch to hydrocortisone'], 'Under 3 to 4 weeks the adrenals recover by themselves, and the 2024 guideline advises no taper from any dose. A taper can still be right for the disease, as in poison ivy or DRESS. Here the rash has gone.'),
  Q(SD, 6, 1, ['tx-aadnpf20'], 'A woman on cyclosporine for erythrodermic psoriasis has creatinine 1.1 mg/dL at week 6. Her baseline was 0.8. Blood pressure is 128/78. What now?', ['Nothing: it is in the normal range', 'Lower the dose and recheck', 'Add lisinopril', 'Stop for good today', 'Give a fluid bolus and go on'], 'The rise is 38% over baseline, and the rule is 25%, whatever the normal range says. Cut the dose, repeat, and stop if it stays up. ACE inhibitors can raise potassium further.'),
  Q(SD, 7, 3, ['tx-cdcvac', 'tx-dupilabel'], 'An 11-month-old boy with severe eczema will start dupilumab. He is due for MMR and varicella at 12 months. What is the best plan?', ['Give both vaccines during treatment', 'Skip both until he is 5', 'Give half doses on treatment', 'Give them first, then start the drug', 'Give them only if titers are low'], 'The label asks to avoid live vaccines during treatment and to complete vaccines before the start. A short delay with good topical care buys protection. Skipping leaves him open to measles for years.'),
];
const F3 = FC(SD, [
  ['Which arrow drives psoriasis?', 'IL-23 to Th17 cells, IL-17 to keratinocytes, with TNF.'],
  ['Which arrows drive atopic dermatitis?', 'IL-4 and IL-13 on the barrier, IL-31 on the itch nerve.'],
  ['Immunosuppressive prednisone dose for vaccine rules', '20 mg a day or 2 mg/kg for 14 days or more; live vaccines 1 month after.'],
  ['Test before azathioprine', 'TPMT.'],
  ['Test before dapsone', 'G6PD.'],
  ['Test before rituximab', 'HBsAg and anti-HBc.'],
  ['Hydroxychloroquine ceiling', '5 mg/kg of real body weight a day; yearly eye exam from year 5.'],
  ['Cyclosporine creatinine rule', 'Over 25% above baseline: cut the dose.'],
  ['Pregnancy wait: methotrexate, mycophenolate, acitretin', '3 months, 6 weeks, 3 years.'],
  ['Side effect that hints at an IL-17 blocker', 'Oral or genital candida; new inflammatory bowel disease.'],
]);
const C3 = spreadAll([
  { id: `case-${SD}-1`, topic: SD, title: 'Thirteen, and nothing holds', setting: 'Pediatric dermatology', src: ['tx-aadped26', 'tx-dupilabel', 'tx-ritlelabel', 'tx-uparinvoq', 'tx-jtf', 'tx-cdcvac'], takeaway: 'Severe eczema after good topical care needs a drug that cuts IL-4 and IL-13 or its JAK switch, not prednisone. Vaccines first, then the shot.',
    steps: [
      st('A 13-year-old boy with dark brown skin has eczema on 40% of his body: thick, gray-violet, with follicular bumps. He misses school and sleeps 4 hours. Three prednisone courses this year each worked for a week. Topical care is sound (he empties the tubes). What now?', [
        ['Start a systemic drug labeled for his age', 'Right. Adequate topical care has failed and the disease rules his life.'], ['A fourth prednisone course, longer', 'Rebound again, and growth pays.'], ['A sedating antihistamine every night for the itch', 'It does not treat the itch of eczema and dulls school days.']], [{ label: 'EASI', value: '32', flag: 'high' }, { label: 'Weight', value: '44 kg' }, { label: 'Prednisone courses', value: '3 in 12 months', flag: 'high' }]),
      st('The family wants the fewest blood tests. Which drug?', [
        ['Dupilumab', 'Yes: no routine labs on the label, eczema from 6 months of age.'], ['Cyclosporine', 'Creatinine every 2 weeks and blood pressure weekly.'], ['Upadacitinib', 'Effective, but with TB test, counts, lipids and a boxed warning; used after others fail.']]),
      st('His second varicella vaccine was missed. What do you do?', [
        ['Give it now, start the drug 2 or more weeks later', 'Right. Live vaccine first.'], ['Start today, vaccine next month', 'The label says to avoid live vaccines on treatment.'], ['Skip it: one dose is enough at his age and with this disease', 'Two doses are the schedule.']]),
      st('At week 12 his EASI is 6. His eyes are red and gritty, vision normal, no pain. What is your move?', [
        ['Lubricating drops; keep the drug', 'Yes. Common and mostly mild.'], ['Stop dupilumab for good', 'Too much for mild conjunctivitis with a great response.'], ['Antibiotic drops for two weeks', 'Bacterial disease gives pus. This is drug-related.']]),
      st('He asks about a tablet instead, because of needles. What must he know about JAK inhibitors?', [
        ['Fast on itch, with a boxed warning', 'Honest and short. The box comes mainly from older patients with arthritis, and it still applies to his label.'], ['They are the same as dupilumab in a pill', 'Different target, different risk.'], ['They are not approved for anyone under 18', 'Two are labeled for eczema from 12.']]),
    ] },
  { id: `case-${SD}-2`, topic: SD, title: 'Numbers on a Tuesday', setting: 'Internal medicine, Dermatology co-managed', src: ['tx-aadnpf20', 'tx-azasps', 'tx-ritux26'], takeaway: 'Most drug harm in dermatology clinics is a schedule that was not read. Weekly means weekly, and mouth sores are a blood count until proven otherwise.',
    steps: [
      st('A 67-year-old man with light brown skin and psoriasis started methotrexate 15 mg 3 weeks ago. He has painful mouth ulcers and a fever of 38.4 °C. His pill box has a tablet in each day. What happened?', [
        ['He took the weekly dose every day', 'Yes. The classic and deadly error.'], ['Hand, foot and mouth disease', 'Look at the pill box again.'], ['Psoriasis of the mouth', 'Rare, and it does not cause fever.']], [{ label: 'WBC', value: '1.2 x10⁹/L', flag: 'low' }, { label: 'Platelets', value: '48 x10⁹/L', flag: 'low' }, { label: 'Creatinine', value: '1.9 mg/dL', flag: 'high' }]),
      st('What is the first step now?', [
        ['Admit, leucovorin, antibiotics', 'Right. Marrow failure with fever is an emergency; leucovorin goes in without waiting for a level.'], ['Double the folic acid and recheck the counts in a week', 'Folic acid does not rescue an overdose.'], ['Mouthwash and a CBC on Friday', 'Neutropenic fever cannot wait.']]),
      st('He recovers. Which finding should have stopped the prescription in the first place?', [
        ['Clearance of 38 mL/min', 'Yes. The drug leaves through the kidney.'], ['Age over 65 alone', 'Age asks for care, not a ban.'], ['Psoriasis of the scalp and nails', 'No.']], [{ label: 'Creatinine clearance before treatment', value: '38 mL/min', flag: 'low' }]),
      st('His psoriasis covers 15%. He has had latent TB treated and hepatitis B serology negative. Which class avoids kidney dosing and marrow risk?', [
        ['An IL-23 blocker', 'Good fit: no renal dose rule, few infections, few labs.'], ['Cyclosporine', 'Kidneys again.'], ['Azathioprine at 2 mg/kg', 'Marrow again, and weak in psoriasis.']]),
    ] },
]);

/* ─────────────────────────── 4. phototherapy and sun protection ─────────────────────────── */
const LS = 'light-sun';
const T4: Topic = {
  id: LS, name: 'Phototherapy and sun protection', short: 'Light and sun', pillar: 'basics', hue: 50, icon: 'Sun',
  oneLiner: 'The same rays that burn also treat. Wavelength sets the depth, dose sets the harm, and skin tone changes both.',
  bigIdeas: [
    'Longer waves go deeper: UVB stays in the epidermis, UVA reaches the dermis, visible light goes further.',
    'Narrowband UVB (311 to 313 nm) is the workhorse: children, pregnancy, all skin tones, no drug.',
    'Start by phototype or by a test dose, step up, and read the skin the next day.',
    'Sunscreen fails by the gram, not by the number. SPF 50 at a quarter of the amount protects like SPF 13.',
    'Dark skin burns less and pigments more. For melasma and dark spots the filter that counts is iron oxide.',
    'Under 6 months: shade, clothes, hat. Sunscreen only on small bare areas when there is nothing else.',
  ],
  tools: ['uv-depth', 'sunscreen-math', 'phototherapy-planner'],
  facts: [
    fact('Words you need', ['tx-sed17', 'tx-aadsun', 'tx-nbtable'], '- UVB: 280 to 320 nm. UVA: 320 to 400 nm. Visible light: 400 to 700 nm.\n- Phototype (Fitzpatrick I to VI): how skin burns and tans, not its color ([[skin-tones]]).\n- MED: the smallest dose that leaves visible erythema a day later.\n- SED: 100 J/m² of burn-weighted UV, a unit of dose. About 4 redden unprepared white skin.\n- SPF: MED with sunscreen divided by MED without, at 2 mg/cm².\n- Broad spectrum: a label that also covers UVA.\n- UPF: the same idea for cloth.\n- PUVA: psoralen plus UVA.'),
    fact('What each band does, and what melanin stops', ['tx-meinhardt08', 'tx-aadsun', 'tx-castanedo14', 'tx-kaidbey79'], '- UVB: sunburn, DNA damage, vitamin D, thicker skin. Stopped by window glass.\n- UVA: tan, wrinkles, most drug photoreactions. Passes window glass.\n- Visible, mostly blue: lasting darkening in brown and dark skin, melasma.\nThe power to burn falls steeply with wavelength: 311 nm has about 6% of the punch of 298 nm, 365 nm less than a thousandth.\nMelanin filters it: about five times more UVB and UVA reaches the upper dermis in white than in Black skin. Less risk is not no risk: melanoma in dark skin often sits on palms, soles or nails, where the sun has little part: [[melanoma]].'),
    fact('How phototherapy works', ['tx-aadnpfuv'], 'UVB drives T cells in the epidermis into cell death, calms dendritic cells and wakes pigment cells in the hair follicle. It treats psoriasis, eczema, vitiligo, pityriasis lichenoides, itch of kidney disease and early mycosis fungoides. Excimer light (308 nm) aims the same effect at a few spots. PUVA goes deeper, for thick plaques and mycosis fungoides, at a higher price in cancer.'),
    fact('Narrowband UVB: the numbers', ['tx-nbtable'], 'Start and step, mJ/cm², by phototype:\n- I: 130, +15. II: 220, +25. III: 260, +40.\n- IV: 330, +45. V: 350, +60. VI: 400, +65.\nCeiling 2,000 for I and II, 3,000 for III and IV, 5,000 for V and VI.\nWith a test: start at 50% of the MED, add 10% of it each session to session 20. Three to five sessions a week.'),
    fact('Reading the skin, missing a week', ['tx-chi22', 'tx-nbtable', 'tx-ucsf16'], 'The next day: nothing, step up. Just visible, repeat. Clear and lasting, skip one visit, go back a dose, halve the steps. Painful or blistered, stop and review.\nMissed 4 to 7 days: same dose. 1 to 2 weeks: down 25%. 2 to 3 weeks: down 50% or start over. Longer: start over.\nNew photosensitizing drug: one phototype lower. Clinics print slightly different tables; use yours.', { varies: true }),
    fact('Who should not, who may', ['tx-aadnpf20', 'tx-chi22'], 'No: xeroderma pigmentosum, lupus, a history of melanoma, cyclosporine now or soon (with PUVA above all).\nYes: pregnancy (narrowband UVB, with folate), children who can stand still with goggles. Eyes always covered; genitals covered; face covered if clear.\nBefore each session ask for new drugs: doxycycline, thiazides, voriconazole, retinoids.'),
    fact('Home units work', ['tx-lite24'], 'LITE trial, 783 people from age 12 with psoriasis: clear or almost clear at 12 weeks in 32.8% at home and 25.6% in the office (difference 7.2 points, 0.8 to 13.5). At least 24 sessions were done by 51% and 16%. In phototypes V and VI: 33% and 15%. Erythema that lasted over 48 hours was more common at home (5.9% against 1.2% of treatments); nobody stopped for harm.', { updated: 'NEJM Evidence 2024' }),
    fact('SPF arithmetic', ['tx-aadsun', 'tx-spf12'], 'Share of burning rays stopped = 1 - 1/SPF. SPF 15: 93%. SPF 30: 97%. SPF 50: 98%. SPF 100: 99%.\nPeople apply 0.5 to 1 mg/cm², a quarter to a half of the test film, and SPF falls in line with it: labeled 70 gave 19, labeled 100 gave 27 at 0.5 mg/cm². That is the real case for a high number.'),
    fact('How to use it', ['tx-aadsun', 'tx-aapsun', 'tx-whouv', 'tx-bom'], 'Broad spectrum, SPF 30 or more (AAP: 15 to 50), water resistant. An adult in swimwear needs about 1 ounce (28 g). On 15 to 30 minutes before, again every 2 hours and after water, sweat or towel.\nFrom a UV index of 3: shade, hat, sleeves, sunglasses first, sunscreen on what is left. Hours to avoid: 10 am to 4 pm. Fresh snow adds about 90% to the dose, sand 20%, water 10%.', { varies: true }),
    fact('Babies and children', ['tx-aapsun', 'tx-bemo26'], 'Under 6 months: out of direct sun, light clothes, brimmed hat. If there is no shade, a little sunscreen on small areas such as face and backs of hands.\nFrom 6 months: zinc oxide or titanium dioxide sting least. The label of the new filter bemotrizinol also starts at 6 months.'),
    fact('Filters in 2026', ['tx-bemo26', 'tx-aapsun'], 'Minerals (zinc oxide, titanium dioxide) sit on the skin and leave a white cast. Organic filters rub in clear; several get into the blood, with no proven harm so far. The AAP suggests avoiding oxybenzone if you can.\nBemotrizinol, up to 6%, joined the US list on June 9, 2026: covers UVA and UVB, hardly absorbed. The first new US filter in over 20 years.', { updated: 'FDA June 2026' }),
    fact('Tinted sunscreen for pigment', ['tx-castanedo14', 'tx-tint25', 'tx-aadsun'], 'Iron oxide gives the tint and stops visible light. Added to hydroquinone in 68 people with melasma, a tinted sunscreen improved the score 15% more than a clear one in 8 weeks. A 2025 trial over one summer (41 women) found no difference in the score but less color contrast with the tint.\nReasonable for melasma and dark spots in phototypes III to VI. Match the shade or it will not be worn. [[dark-spots]]', { updated: '2025 trial' }),
    fact('Tanning beds and vitamin D', ['tx-boniol12', 'tx-whouv', 'tx-aadsun'], 'Ever using a sunbed raises melanoma risk by about 20% (relative risk 1.20, 1.08 to 1.34), more if it starts before 35. A tan is a sign of damage, and a "base tan" protects very little.\nVitamin D comes from food and drops, not from tanning. Exclusively breastfed babies need drops whatever their color.'),
  ],
  traps: [
    'Choosing phototype by skin color. Ask: do you burn, do you tan?',
    'Stepping up the dose in dark skin because "nothing is red". Feel for heat, ask for pain, look for violet or deep brown.',
    'Going on at the old dose after two weeks away.',
    'Clear SPF 50 for melasma. Visible light walks through it.',
    'SPF times minutes. The film is gone long before the sum is.',
    'Telling a Black patient that sunscreen is not for them. For pigment and photosensitive disease it is.',
  ],
};
const Q4: Question[] = [
  Q(LS, 1, 2, ['tx-nbtable'], 'A woman with very dark skin has reached 900 mJ/cm² of narrowband UVB for vitiligo. She misses 11 days with flu. What dose does she get on return?', ['900', '965', 'About 675', '400, start over', '1,100 to catch up'], 'One to two weeks away: cut by 25%, 900 to 675. Up to a week keeps the dose, and more than three weeks starts over. Skin loses its tolerance in days, so catching up burns.'),
  Q(LS, 2, 4, ['tx-spf12', 'tx-aadsun'], 'A father sprays his son with SPF 50 in a thin film, about a quarter of the test amount. What protection does the boy have?', ['SPF 50', 'SPF 25', 'None at all', 'SPF 200 after two coats', 'About SPF 13'], 'Protection falls in line with the film: 1 + 49 x 0.25 is about 13. Trials with SPF 70 and 100 at that amount measured 19 and 27. A second coat would help, but numbers do not multiply.'),
  Q(LS, 3, 0, ['tx-castanedo14', 'tx-aadsun'], 'A 35-year-old woman with brown skin wears clear SPF 50 every day, yet her melasma darkens each summer. What change makes most sense?', ['A tinted sunscreen with iron oxide', 'SPF 100, clear', 'A UVB-only filter', 'Stop sunscreen: it is irritating her', 'Zinc oxide nanoparticles, clear'], 'Visible light drives pigment in brown skin and clear sunscreens let it pass. Iron oxide blocks it. SPF only measures burning rays, so 100 instead of 50 changes 1%.'),
  Q(LS, 4, 3, ['tx-aapsun'], 'Parents of a 3-month-old with light skin plan a day at a Florida beach. What do you tell them?', ['SPF 50 all over every 2 hours', 'Babies do not burn in the shade of a cap', 'A tanning oil for babies', 'Shade, clothes, hat; sunscreen on small bare areas if needed', 'Fifteen minutes of sun for vitamin D'], 'Under 6 months shade and clothing come first, with a little sunscreen on face or hands if there is no other way. Whole-body sunscreen exposes thin skin to filters. Vitamin D comes as drops.'),
  Q(LS, 5, 1, ['tx-chi22'], 'A 10-year-old boy had his seventh narrowband UVB session for psoriasis yesterday. Today the trunk is clearly pink-red and warm, not painful, and it is still there at 48 hours. What is the next step?', ['Go on with the planned step up', 'Skip one session, go back a dose, halve the steps', 'Same dose tomorrow', 'Stop phototherapy for good', 'Admit for burns care'], 'Well-defined erythema (grade 2) asks for one visit off, the dose before last, and smaller steps. The same dose is right for barely visible erythema. Pain or blisters would stop the course for review.'),
  Q(LS, 6, 2, ['tx-aadsun', 'tx-meinhardt08'], 'A truck driver with light skin has deeper wrinkles and more sun damage on the left side of his face. Which rays came through the side window?', ['UVC', 'UVB only', 'UVA', 'None: glass stops UV', 'Infrared only'], 'Glass stops UVB and lets UVA through, and UVA reaches the dermis, where it breaks collagen. He does not burn in the cab, which is why he never thought of sunscreen there.'),
];
const F4 = FC(LS, [
  ['UVB, UVA, visible light in nm', '280 to 320, 320 to 400, 400 to 700.'],
  ['What passes window glass?', 'UVA and visible light. UVB does not.'],
  ['MED', 'Smallest UV dose that leaves visible erythema after a day.'],
  ['NB-UVB start and step, type III', '260 and +40 mJ/cm².'],
  ['NB-UVB after 10 missed days', 'Cut the dose by 25%.'],
  ['Share of burning rays stopped by SPF', '1 - 1/SPF: 15 gives 93%, 30 gives 97%, 50 gives 98%.'],
  ['Amount of sunscreen for an adult in swimwear', 'About 1 ounce, every 2 hours.'],
  ['UV index at which to protect', '3 and up.'],
  ['Sunscreen under 6 months', 'Shade and clothes first; small areas only if there is no other way.'],
  ['What blocks visible light?', 'Iron oxide: the tint.'],
]);
const C4 = spreadAll([
  { id: `case-${LS}-1`, topic: LS, title: 'Nine years old, three times a week', setting: 'Phototherapy unit', src: ['tx-nbtable', 'tx-chi22', 'tx-lite24', 'tx-ucsf16'], takeaway: 'Phototherapy is dose, day-after reading, and showing up. On dark skin ask about heat and pain, because pink may not show.',
    steps: [
      st('A 9-year-old girl with dark brown skin (always tans, rarely burns) has guttate psoriasis on 20% of her body after a sore throat. Creams for so many drops are hopeless. Which light treatment suits her?', [
        ['Narrowband UVB', 'Right: no drug, whole body, used in children.'], ['Oral PUVA', 'Psoralen, eye protection all day and long-term cancer risk. Not for a child with drops.'], ['Excimer laser to each single spot, twice a week', 'There are 300 spots.']], [{ label: 'Affected skin', value: '20%', flag: 'high' }, { label: 'Phototype', value: 'V' }]),
      st('By the table, where do you start and how do you step?', [
        ['350 mJ/cm², plus 60 each time', 'Yes, type V.'], ['130 mJ/cm², plus 15', 'Type I. She would need months.'], ['2,000 mJ/cm² at once, because her skin is dark', 'A burn. Dark skin burns too.']]),
      st('After session 6 she says her back "was hot and hurt at night". You see no pink, only a deeper violet-brown tint that stays. What grade do you treat this as?', [
        ['Clear erythema: skip one, back a dose', 'Right. Pain, warmth and a violet tint are erythema on dark skin.'], ['No erythema: step up', 'The trap. "Not pink" is not "no burn".'], ['Allergy to the lamp: switch her to UVA in the same cabinet', 'There is no such thing here.']]),
      st('The family lives 70 miles away and has missed half the visits. What do you suggest?', [
        ['A home unit with a written dose plan', 'Good. In LITE home did at least as well, because people finished the course.'], ['Double the dose at each visit she can make', 'That does not make up for missed days.'], ['Tanning salon nearby', 'Mostly UVA, no dose control, more cancer.']]),
    ] },
  { id: `case-${LS}-2`, topic: LS, title: 'Beach week', setting: 'Family medicine, Palm Beach County', src: ['tx-spf12', 'tx-aadsun', 'tx-aapsun', 'tx-whouv', 'tx-castanedo14'], takeaway: 'Ask how much, how often and what for. Then clothes and shade first, enough grams on the rest, a tint for pigment.',
    steps: [
      st('A family plans a week at the beach, UV index 10. The father, very light skin, burned last year "with SPF 50". One 90 g bottle lasted four people the week. What do you explain?', [
        ['A quarter of the film gives a quarter of the number', 'Right, near SPF 13. One adult needs about 1 ounce each time.'], ['SPF 50 was fake', 'More likely the amount was.'], ['He needs SPF 100, put on once in the morning before breakfast', 'Every number washes and rubs off.']], [{ label: 'UV index', value: '10', flag: 'high' }, { label: 'Used in a week, 4 people', value: '90 g', flag: 'low' }]),
      st('The mother has brown skin and melasma. She says she never burns and skips sunscreen. Your advice?', [
        ['A tinted sunscreen and a wide hat', 'Yes. Visible light and UVA feed her melasma without a burn.'], ['Nothing: her own melanin is enough', 'Not for pigment disease.'], ['Clear SPF 100', 'It lets visible light through.']]),
      st('The 4-month-old comes along. What do you say about him?', [
        ['Shade, long light clothes, hat; sunscreen only on small areas', 'Right.'], ['Full sunscreen every 2 hours', 'Not under 6 months.'], ['Ten minutes of sun a day on bare skin, so that he makes vitamin D', 'He gets drops.']]),
      st('Their 16-year-old wants a "base tan" in a salon first. What is true?', [
        ['It adds melanoma risk and hardly protects', 'Right: relative risk 1.20 for ever use, higher when started young.'], ['It protects like SPF 30', 'Far from it.'], ['UVA lamps are safe', 'UVA ages skin and adds to cancer.']]),
    ] },
]);

/* ─────────────────────────── 5. skin procedures ─────────────────────────── */
const SS = 'skin-surgery';
const T5: Topic = {
  id: SS, name: 'Skin procedures', short: 'Procedures', pillar: 'basics', hue: 0, icon: 'Scissors',
  oneLiner: 'Count the milligrams, follow the tension lines, know the nerve under the blade, and take the right piece of skin.',
  bigIdeas: [
    'A biopsy answers the question you ask: depth for a possible melanoma, fat for a nodule, a blister edge plus normal-looking skin beside it for blistering disease.',
    '1% means 10 mg in 1 mL. Work out the ceiling before you draw up.',
    'Ellipse: three times as long as wide, along the tension lines.',
    'Three nerves deserve fear: temporal branch at the temple, marginal mandibular at the jaw edge, spinal accessory in the side of the neck.',
    'Do not stop blood thinners for a small skin excision.',
    'Clean, petrolatum, cover. No routine antibiotics, no antibiotic ointment.',
  ],
  tools: ['ellipse-lab', 'lidocaine-dose', 'suture-planner', 'danger-zones'],
  facts: [
    fact('Words you need', ['tx-aafpfusi', 'tx-aafplac', 'tx-mott03'], '- Shave: a horizontal slice, thin or saucer deep.\n- Punch: a round blade to the fat, 2 to 8 mm.\n- Fusiform (elliptical) excision: a boat-shaped piece, closed in a line.\n- Relaxed skin tension lines (often called Langer lines): the directions in which skin pulls least across a cut.\n- Dog ear: a mound at the end of a scar from a tip that is too blunt.\n- Undermining: freeing the edges in the upper fat so they meet.\n- Second intention: leaving a wound open to fill by itself.\n- Keloid: a scar that grows past the wound. Hypertrophic scar: raised, but inside it.'),
    fact('Which biopsy?', ['tx-aafpfusi', 'tx-aafplac'], '- Rash: 4 mm punch of a fresh, untreated spot.\n- Raised benign spot, or suspected basal cell cancer: shave.\n- Possible melanoma: the whole lesion with 1 to 3 mm of margin and full depth. [[melanoma]]\n- Nodule or panniculitis: deep incision with fat.\n- Blister: edge of a new blister for the microscope, skin beside it for immunofluorescence. [[pemphigoid]]\n- Purpura: a lesion under 48 hours old. [[vasculitis]]'),
    fact('Lidocaine: ceilings and toxicity', ['tx-xylolabel', 'tx-aafplido'], 'Label: 4.5 mg/kg, at most 300 mg plain. 7 mg/kg, at most 500 mg with epinephrine. A 5-year-old of 23 kg: 75 to 100 mg (3.3 to 4.4 mg/kg). Infants and toddlers get into trouble at about half the adult level.\nWorks in under 2 minutes; lasts 1.5 to 2 hours plain, 2 to 6 with epinephrine.\nExample: 12 kg toddler of 2, 1% plain: 12 x 2.2 = 26 mg, 2.6 mL.\nToxicity comes in order: numb lips and metallic taste, ringing ears and dizziness, drowsy or restless, twitching, seizure, then breathing and heart. Draw back, inject slowly, keep talking to the patient. Treatment: stop, airway and oxygen, a benzodiazepine, lipid emulsion.', { varies: true }),
    fact('Epinephrine, buffering, numbing cream', ['tx-aafplac', 'tx-aafplido', 'tx-emla'], '- Epinephrine up to 1:100,000 is safe in fingers and toes with good circulation, 1:200,000 on nose and ears.\n- 9 parts lidocaine to 1 part bicarbonate 8.4% stings less. So do warmth, a thin needle and a slow hand.\n- Lidocaine-epinephrine-tetracaine gel from 1 month: 20 to 30 minutes on face or scalp cuts.\n- Lidocaine-prilocaine cream ceiling: 1 g up to 3 months or under 5 kg, 2 g to 12 months, 10 g at 1 to 6 years, 20 g at 7 to 12 years.'),
    fact('The ellipse', ['tx-aafpfusi'], 'Width = lesion + margin on both sides. Length = 3 times the width. Tips 30° or less, blade upright, down to the fat, all along the tension lines. Undermine in the upper fat, bury absorbable stitches if it pulls, evert the skin.\nA 6 mm mole with 2 mm margins makes a 30 mm scar. Say so before you cut.'),
    fact('Stitches: size and day out', ['tx-aafplac'], '- Face: 5-0 or 6-0, out day 3 to 5.\n- Scalp and arms: day 7 to 10.\n- Trunk, legs, hands, feet: day 10 to 14.\n- Palms and soles: day 14 to 21.\nMost sites 4-0; back, scalp, palms and soles 3-0. At 2 weeks a wound has 8 to 15% of its final strength, so tape it and rest it. Clean cuts can be closed up to 18 hours after injury, on the head up to 24.', { varies: true }),
    fact('Cold: seconds and margins', ['tx-cryo20'], '- Skin tag 5 seconds. Molluscum 5 to 10.\n- Actinic keratosis 5 to 20, 1 to 2 mm margin.\n- Seborrheic keratosis 10 to 15. Common wart 10 to 30, 2 mm margin, repeat every few weeks.\nCount from full ice ball. Stay under 30 seconds on benign spots. Never freeze what has no diagnosis.\nPigment cells die before other cells: on brown and dark skin a white spot can last for good. Choose another way on the face, or test one spot.'),
    fact('Abscess', ['tx-abscess18'], 'Numb around it, cut along the tension lines over the soft point, break the pockets, rinse. Small ones need no packing.\nTrimethoprim-sulfamethoxazole or clindamycin afterward lowers failure by about 5% at a month and new abscesses by about 8% at 3 months. The panel prefers trimethoprim-sulfamethoxazole for less diarrhea. Child doses and cellulitis: [[cellulitis]].'),
    fact('Nerves you can lose', ['tx-facecutis', 'tx-facial22'], '- Temporal branch: from 0.5 cm below the tragus to 2 cm above the outer brow. Lost: the brow falls.\n- Marginal mandibular: along the jaw edge, up to 17 mm below the angle. Lost: a crooked lower lip.\n- Zygomatic: the eye does not close. Buccal: weak upper lip and cheek.\n- Spinal accessory at Erb\'s point, back edge of the sternocleidomastoid, a third to half way down. Lost: shoulder droop and a winged blade.\nTest the movement before you numb.'),
    fact('Blood thinners stay', ['tx-bsds23'], 'UK surgeons\' guideline 2023, for simple excisions with direct closure: continue aspirin, clopidogrel and direct anticoagulants; continue warfarin if the INR is under 3.5. A stroke costs more than a bruise. Flaps and grafts: discuss a 24 to 48 hour pause of a direct anticoagulant. Press for 10 minutes by the clock.', { updated: 'BSDS 2023' }),
    fact('Who needs an antibiotic', ['tx-abxderm'], 'Infection without one: simple excision 0.5%, face 0.8%, below the knee 6.9%, wedge of lip or ear 8.6%, graft 8.7%, groin 10%.\nOne dose 30 to 60 minutes before (cephalexin 2 g in adults) is considered for the last four groups. For the heart: only high-risk valves and defects, and only when cutting infected skin or into the mouth. Penicillin allergy: clindamycin or azithromycin for skin outside the mouth; clindamycin is no longer advised for mouth sites.'),
    fact('Wound care and open healing', ['tx-smack96', 'tx-second26', 'tx-mott03'], 'Water, petrolatum, cover, daily, until it is closed. A dry scab slows healing.\nLeft open, hollows heal best: beside the nose, inner eye, ear bowl, temple (accepted scars in 97% against 78% on bulging sites such as nose tip, lip and chin). Best under 1 to 1.5 cm; count on 6 weeks and more.'),
    fact('Keloids', ['tx-keloid09', 'tx-keloid24'], '15 to 20 times more common in dark skin, peak from 10 to 20 years: chest, shoulders, upper arms, earlobes, jaw.\n- Prevent: no optional cuts there, no pull, silicone sheet 12 to 24 hours a day for 2 to 3 months.\n- Treat: triamcinolone 10 to 40 mg/mL into the scar every 4 to 6 weeks, with cryotherapy or fluorouracil.\n- Excision alone: 50 to 100% come back. Add steroid 10 to 14 days after surgery, or radiation in adults.', { updated: 'AAFP 2024' }),
  ],
  traps: [
    'Freezing or shaving a dark spot without a diagnosis.',
    'Drawing the ellipse round the mole first and looking at the tension lines second.',
    'Two percent lidocaine for a toddler. Half the volume, same milligrams, no gain.',
    'Testing the eyebrow after the anesthetic.',
    'Punching the center of an ulcer: you get dead tissue. Take the edge.',
    'Cutting out a keloid on its own.',
  ],
};
const Q5: Question[] = [
  Q(SS, 1, 1, ['tx-xylolabel'], 'A 6-year-old boy weighs 20 kg. You will close a chin cut with plain 1% lidocaine. What is the most you may inject, using the 4.4 mg/kg upper end of the label example?', ['0.9 mL', '8.8 mL', '14 mL', '30 mL', '88 mL'], '20 x 4.4 = 88 mg, and 1% holds 10 mg per mL, so 8.8 mL. 88 mL confuses mg with mL. 14 mL is 7 mg/kg, the ceiling with epinephrine. Two mL will do the job.'),
  Q(SS, 2, 3, ['tx-aafpfusi'], 'You excise an 8 mm mole from the forearm with 2 mm margins. How long should the ellipse be?', ['12 mm', '16 mm', '24 mm', '36 mm', '60 mm'], 'Width is 8 + 2 + 2 = 12 mm, length three times that: 36 mm. At 24 mm (2:1) the tips are blunt and dog ears form. Tell the patient the length of the scar, not of the mole.'),
  Q(SS, 3, 0, ['tx-facecutis'], 'A 17-year-old girl had a lymph node removed from the back triangle of the neck. Six weeks later her shoulder hangs and she cannot lift the arm to comb her hair. Which nerve was cut?', ['Spinal accessory', 'Great auricular', 'Marginal mandibular', 'Long thoracic', 'Suprascapular'], 'The accessory nerve runs just under the skin from Erb\'s point to the trapezius. The great auricular nerve gives only numbness of the earlobe. The long thoracic nerve wings the blade on pushing forward, and lies in the armpit.'),
  Q(SS, 4, 4, ['tx-bsds23'], 'A 74-year-old man on apixaban for atrial fibrillation needs a 7 mm basal cell cancer cut from the back and closed directly. What do you do with the apixaban?', ['Stop it 5 days before', 'Switch to heparin', 'Stop it for good', 'Give vitamin K', 'Continue it'], 'For a small excision with direct closure the 2023 guideline says go on. Bleeding is a nuisance you can press on; a stroke is not. Bridging adds bleeding without benefit. Vitamin K does nothing to apixaban.'),
  Q(SS, 5, 2, ['tx-cryo20'], 'A 22-year-old woman with dark brown skin wants flat warts on her cheeks frozen. What is the harm she must hear about first?', ['Hair growth', 'Nerve palsy', 'White spots that may stay', 'Allergy to nitrogen', 'Spread of the virus'], 'Pigment cells are the most cold-sensitive cells in the skin, and lost color on dark skin may not return. Try a topical route first. Nerve injury is rare on the cheek with short freezes.'),
  Q(SS, 6, 1, ['tx-keloid09', 'tx-keloid24'], 'A 14-year-old Black girl has a 2 cm smooth, firm, itchy lump behind each earlobe a year after piercing. She asks to have them cut off. What do you advise?', ['Cut them off and wait', 'Steroid injections, and surgery only with steroid after it', 'Oral antibiotics for 10 days', 'Punch biopsy of both', 'Laser hair removal'], 'These are keloids: excision alone brings back 50 to 100%, often larger. Injected triamcinolone flattens many, and steroid 10 to 14 days after surgery lowers return. There is no infection, and a biopsy is one more wound.'),
  Q(SS, 7, 3, ['tx-abxderm'], 'Which patient should get a single antibiotic dose before skin surgery?', ['Shave of a mole, mitral valve prolapse', 'Clean cheek excision, knee prosthesis 5 years ago', 'Punch biopsy in a man with diabetes', 'Wedge excision through the lip, prosthetic heart valve', 'Excision on the back, pacemaker'], 'The lip wedge opens the mouth, and a prosthetic valve is in the high-risk group: endocarditis cover applies. Clean skin in the others needs none, whatever is implanted.'),
];
const F5 = FC(SS, [
  ['Milligrams in 1 mL of 1% lidocaine', '10 mg.'],
  ['Lidocaine maximum, plain and with epinephrine', '4.5 mg/kg up to 300 mg; 7 mg/kg up to 500 mg.'],
  ['First signs of lidocaine toxicity', 'Numb lips, metallic taste, ringing ears, dizziness.'],
  ['Buffering recipe', '9 parts lidocaine, 1 part sodium bicarbonate 8.4%.'],
  ['Ellipse, length to width', '3 to 1, along the tension lines.'],
  ['Dog ear', 'Skin mound at the end of a scar whose tip was too blunt.'],
  ['Face stitches out on day', '3 to 5.'],
  ['Temporal branch: loss', 'The eyebrow falls and cannot be raised.'],
  ['Where wounds heal best when left open', 'Hollows of nose, eye, ear and temple.'],
  ['Keloid against hypertrophic scar', 'A keloid grows beyond the wound; a hypertrophic scar stays inside it.'],
]);
const C5 = spreadAll([
  { id: `case-${SS}-1`, topic: SS, title: 'Chin against coffee table', setting: 'Emergency department', src: ['tx-aafplac', 'tx-xylolabel', 'tx-aafplido', 'tx-smack96'], takeaway: 'Numb with gel, count milligrams, glue when it is clean and still, and send them home with petrolatum.',
    steps: [
      st('A 2-year-old girl with dark brown skin, 12 kg, has a clean 1.5 cm cut under the chin, 2 hours old, gaping a little. She screams at white coats. First step?', [
        ['Lidocaine-epinephrine-tetracaine gel for 20 to 30 minutes', 'Right: labeled for this use from 1 month in the review, works on the face.'], ['Straight to injected lidocaine', 'More pain, more fear, and often not needed.'], ['General anesthesia in the operating room, as she will not hold still', 'Not for 1.5 cm.']], [{ label: 'Weight', value: '12 kg' }, { label: 'Age of the cut', value: '2 h' }]),
      st('The edges are clean and meet without pull. She will not hold still for stitches. Which closure?', [
        ['Tissue glue over the closed cut', 'Good: clean, straight, low tension, under 12 hours.'], ['Leave it open and let it fill in by itself', 'It gapes and would scar wide.'], ['Staples', 'Not on a face.']]),
      st('You decide to inject a little 1% plain lidocaine after all. What is a safe ceiling at 2 years and 12 kg?', [
        ['About 2.6 mL', 'Yes: half of 4.4 mg/kg, 2.2 x 12 = 26 mg. You will need less than 1 mL.'], ['About 5 mL', 'That is the ceiling for a child over 3.'], ['About 12 mL', '120 mg: seizure territory.']]),
      st('The mother asks which antibiotic cream to buy. She also worries about a dark mark. What do you say?', [
        ['None; keep the glue dry', 'Right. Petrolatum loosens glue, and antibiotic ointment adds allergy. Pigment fades over months.'], ['Triple antibiotic three times a day', 'It dissolves glue and sensitizes.'], ['Hydroquinone from tomorrow', 'Not on a fresh wound, nor at 2.']]),
    ] },
  { id: `case-${SS}-2`, topic: SS, title: 'The mole on the temple', setting: 'Dermatology clinic', src: ['tx-facecutis', 'tx-facial22', 'tx-aafpfusi', 'tx-bsds23', 'tx-cryo20'], takeaway: 'Diagnosis before destruction, full depth for a dark changing spot, the nerve tested first, and thinners left alone.',
    steps: [
      st('A 66-year-old man with light skin has a flat, uneven dark spot of 8 mm on the temple, larger than last year. He takes aspirin and clopidogrel after a stent 4 months ago. He asks you to freeze it. What do you say?', [
        ['No. It needs a biopsy to its full depth', 'Right. Freezing destroys the evidence.'], ['Yes, 20 seconds, twice', 'Pathology is lost for good.'], ['Watch it for 6 months and photograph it', 'It has changed already.']], [{ label: 'Size', value: '8 mm, was 5 mm', flag: 'high' }]),
      st('You plan a narrow excision with 2 mm margins. How long is the ellipse?', [
        ['36 mm', 'Yes: 8 + 4 = 12 mm wide, times 3.'], ['24 mm', '2:1 leaves dog ears.'], ['12 mm', 'That is the width.']]),
      st('Which test must you chart before the anesthetic?', [
        ['Can he raise that eyebrow', 'Right. The temporal branch is shallow here, and lidocaine alone can numb it for hours.'], ['Can he smile', 'That is lower down.'], ['Can he feel a touch on his chin', 'A different nerve.']]),
      st('What about his tablets?', [
        ['Go on with both', 'Yes. A 4-month-old stent can clot; the wound can be pressed.'], ['Stop both a week before', 'A stent clot kills.'], ['Stop aspirin, keep clopidogrel until the stitches are out', 'No gain for a small closure.']]),
      st('After surgery the brow is weak. It is 2 hours since the injection of lidocaine with epinephrine. What now?', [
        ['Wait until tomorrow and test again', 'Right. The block lasts 2 to 6 hours.'], ['Call plastic surgery for nerve repair tonight', 'Too early.'], ['Tell him it is permanent', 'You do not know that yet.']]),
    ] },
]);

export const DOMAIN: Domain = {
  sources: SOURCES,
  topics: [T1, T2, T3, T4, T5],
  questions: [...Q1, ...Q2, ...Q3, ...Q4, ...Q5],
  flashcards: [...F1, ...F2, ...F3, ...F4, ...F5],
  cases: [...C1, ...C2, ...C3, ...C4, ...C5],
  notConfirmed: NOT_CONFIRMED,
};
