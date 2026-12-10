import type { ResearchReview } from '../types.ts';

export const SAMPLE_REVIEWS: ResearchReview[] = [
  {
    id: 'sample-clinical-llms',
    title: 'Clinical LLMs in Low-Resource Languages',
    researchQuestion:
      'Where do current medical language model methods fail to transfer across non-English clinical settings and longitudinal patient records?',
    createdAt: '2026-11-18T09:30:00.000Z',
    updatedAt: '2026-12-08T14:20:00.000Z',
    shortlistedGapIds: ['sample-gap-1'],
    notesByGapId: {
      'sample-gap-1':
        'Strong candidate for thesis chapter 2 — we can pair bilingual clinical guidelines with lightweight retrieval evaluation.',
    },
    papers: [
      {
        id: 'smp-1',
        title:
          'Evaluating Zero-Shot Prompting of Medical Language Models on Multilingual Clinical Vignettes',
        authors: ['A. Mensah', 'R. K. Patel', 'L. Chen'],
        year: 2025,
        venue: 'Journal of Biomedical Informatics',
        abstract:
          'We benchmark zero-shot prompting across 1,400 translated clinical diagnostic vignettes in English, Swahili, and Hindi. While English diagnostic accuracy reaches 81%, performance drops by 29 percentage points in Swahili due to colloquial symptom descriptions and missing regional disease priors.',
        doi: '10.1016/j.jbi.2025.104612',
        url: 'https://doi.org/10.1016/j.jbi.2025.104612',
        citationCount: 42,
        source: 'openalex',
        classification: {
          methodCategory: 'Zero-Shot Prompting',
          domainCategory: 'Multilingual Triage',
          datasetOrSetting: '1,400 clinical vignettes (EN, SW, HI)',
          keyFinding:
            'Zero-shot accuracy drops 29 points in Swahili compared to English on symptom-driven clinical vignettes.',
          limitations: [
            'Relies on machine-translated vignettes rather than authentic patient transcripts',
            'Does not evaluate retrieval of regional clinical guidelines',
          ],
        },
      },
      {
        id: 'smp-2',
        title:
          'Guideline-Grounded Retrieval-Augmented Generation for English Emergency Department Triage',
        authors: ['H. Al-Mansoor', 'E. Lindqvist'],
        year: 2025,
        venue: 'NPJ Digital Medicine',
        abstract:
          'Integrating curated emergency triage protocols via dense retrieval reduces hallucinated treatment advice by 47% on English emergency department discharge summaries. However, evaluation is restricted to a single US academic hospital system using English-only notes.',
        doi: '10.1038/s41746-025-01418-2',
        url: 'https://doi.org/10.1038/s41746-025-01418-2',
        citationCount: 68,
        source: 'openalex',
        classification: {
          methodCategory: 'Retrieval-Augmented Generation',
          domainCategory: 'Acute Clinical Notes',
          datasetOrSetting: 'Single-center US emergency department notes (EN)',
          keyFinding:
            'Protocol-grounded RAG cuts unsupported treatment suggestions nearly in half on English ED notes.',
          limitations: [
            'Tested strictly on English emergency notes from one health system',
            'Dense retriever performance degrades on code-switched terminology',
          ],
        },
      },
      {
        id: 'smp-3',
        title:
          'Parameter-Efficient LoRA Adaptation for Medical Question Answering in Spanish and Portuguese',
        authors: ['M. Silva-Torres', 'C. Ramirez', 'J. Okafor'],
        year: 2024,
        venue: 'Findings of EMNLP',
        abstract:
          'We fine-tune 8B open-weight models using LoRA on 28,000 Iberian and Latin American medical board questions. Parameter-efficient adaptation improves exam accuracy over prompting, yet fails to generalize to noisy outpatient dialogue notes.',
        url: 'https://arxiv.org/abs/2409.11824',
        citationCount: 51,
        source: 'arxiv',
        classification: {
          methodCategory: 'LoRA Fine-Tuning',
          domainCategory: 'Medical Exam Benchmarks',
          datasetOrSetting: '28k Spanish & Portuguese medical licensing MCQs',
          keyFinding:
            'LoRA fine-tuning boosts non-English medical exam accuracy but overfits to structured multiple-choice stems.',
          limitations: [
            'Evaluated only on static multiple-choice exams, not real patient encounters',
            'Requires large curated training sets unavailable for lower-resource languages',
          ],
        },
      },
      {
        id: 'smp-4',
        title:
          'Longitudinal Electronic Health Record Summarization Using Structured Temporal Prompting',
        authors: ['S. Watanabe', 'D. Brooks', 'N. Varma'],
        year: 2025,
        venue: 'AMIA Annual Symposium',
        abstract:
          'We introduce explicit chronological timeline prompting for summarizing 12-month oncology histories from MIMIC-IV. Temporal scaffolding lowers missed medication interactions, though long-context attention drift remains unresolved beyond 15 visits.',
        citationCount: 34,
        source: 'crossref',
        classification: {
          methodCategory: 'Zero-Shot Prompting',
          domainCategory: 'Longitudinal EHR',
          datasetOrSetting: 'MIMIC-IV English 12-month oncology histories',
          keyFinding:
            'Timeline scaffolding reduces missed medication conflicts in English multi-visit EHR summaries.',
          limitations: [
            'Attention drift causes omissions past 15 longitudinal visits',
            'Evaluated exclusively on high-resource English ICU/oncology EHR records',
          ],
        },
      },
      {
        id: 'smp-5',
        title:
          'Cross-Lingual Knowledge Distillation for Compact Rural Health Decision Support',
        authors: ['K. Ndiaye', 'P. Subramanian'],
        year: 2026,
        venue: 'arXiv (cs.CL)',
        abstract:
          'We distill diagnostic rationales from a frontier English model into a 3B multilingual student model for maternal health triage in Wolof and Hausa. Edge latency drops below 400ms, yet factual calibration errors increase when patients report multiple chronic comorbidities.',
        url: 'https://arxiv.org/abs/2602.04419',
        citationCount: 14,
        source: 'arxiv',
        classification: {
          methodCategory: 'Cross-Lingual Distillation',
          domainCategory: 'Multilingual Triage',
          datasetOrSetting: 'Maternal triage dialogues in Wolof & Hausa',
          keyFinding:
            'Distilled 3B models run locally under 400ms but lose calibration under multi-visit comorbidities.',
          limitations: [
            'No mechanism to verify distilled outputs against updated local ministry guidelines',
            'Limited to single-turn maternal triage rather than longitudinal follow-up',
          ],
        },
      },
      {
        id: 'smp-6',
        title:
          'Retrieval-Augmented Medical Question Answering Over Standardized English Licensing Corpora',
        authors: ['T. Holloway', 'Y. Zhang'],
        year: 2024,
        venue: 'ACL BioNLP Workshop',
        abstract:
          'Combining textbook chunk retrieval with re-ranking yields +8.4% accuracy on MedQA and PubMedQA. Error analysis shows gains flatten when clinical reasoning requires reconciling contradictory historical patient measurements.',
        citationCount: 79,
        source: 'openalex',
        classification: {
          methodCategory: 'Retrieval-Augmented Generation',
          domainCategory: 'Medical Exam Benchmarks',
          datasetOrSetting: 'MedQA & PubMedQA English benchmarks',
          keyFinding:
            'Textbook retrieval improves standardized exam scores but struggles with conflicting temporal evidence.',
          limitations: [
            'Static exam benchmarks omit longitudinal ambiguity and code-switching',
            'English textbook corpora do not reflect regional formulary constraints',
          ],
        },
      },
      {
        id: 'smp-7',
        title:
          'Instruction-Tuned Small Language Models for Emergency Discharge Coding in English Hospitals',
        authors: ['F. Rossi', 'B. Gallagher', 'M. Osei'],
        year: 2025,
        venue: 'JAMIA',
        abstract:
          'LoRA-tuned 7B models match proprietary models on ICD-10 discharge coding across 18,000 English emergency notes while preserving on-premise privacy. Generalization to community clinics with unstructured handoff notes was not evaluated.',
        citationCount: 27,
        source: 'crossref',
        classification: {
          methodCategory: 'LoRA Fine-Tuning',
          domainCategory: 'Acute Clinical Notes',
          datasetOrSetting: '18,000 English hospital discharge records',
          keyFinding:
            'On-premise LoRA models match larger models on English ICD-10 coding.',
          limitations: [
            'Trained on clean hospital templates; fragile on informal or bilingual clinic notes',
            'Does not track patient trajectory across repeat admissions',
          ],
        },
      },
      {
        id: 'smp-8',
        title:
          'Zero-Shot Diagnostic Calibration Across Standardized English Medical Examinations',
        authors: ['J. Lindholm', 'S. Agarwal'],
        year: 2024,
        venue: 'Lancet Digital Health',
        abstract:
          'We analyze confidence calibration of zero-shot prompting across USMLE-style datasets. Models exhibit systematic overconfidence on rare presentations and under-represent non-Western epidemiological baselines.',
        citationCount: 112,
        source: 'openalex',
        classification: {
          methodCategory: 'Zero-Shot Prompting',
          domainCategory: 'Medical Exam Benchmarks',
          datasetOrSetting: 'USMLE & MedMCQA English exams',
          keyFinding:
            'Zero-shot models remain systematically overconfident on rare cases and Western-skewed priors.',
          limitations: [
            'Calibration evaluated solely on English exam items',
            'No retrieval or local adaptation tested to correct regional priors',
          ],
        },
      },
    ],
    analysis: {
      generatedAt: '2026-12-08T14:20:00.000Z',
      corpusPaperIds: [
        'smp-1',
        'smp-2',
        'smp-3',
        'smp-4',
        'smp-5',
        'smp-6',
        'smp-7',
        'smp-8',
      ],
      synthesisSummary:
        'Current literature clusters heavily around English medical exams and single-encounter hospital notes using zero-shot prompting or LoRA fine-tuning. Two stark blind spots stand out: retrieval-augmented pipelines are almost never evaluated on multilingual or code-switched triage, and longitudinal multi-visit patient records remain largely untouched by retrieval or cross-lingual adaptation methods.',
      methods: [
        'Zero-Shot Prompting',
        'Retrieval-Augmented Generation',
        'LoRA Fine-Tuning',
        'Cross-Lingual Distillation',
      ],
      domains: [
        'Medical Exam Benchmarks',
        'Acute Clinical Notes',
        'Multilingual Triage',
        'Longitudinal EHR',
      ],
      matrixCells: [
        {
          method: 'Zero-Shot Prompting',
          domain: 'Medical Exam Benchmarks',
          paperIds: ['smp-8'],
          status: 'sparse',
          cellNote: 'Covered by calibration studies, though overconfidence on rare diseases persists.',
        },
        {
          method: 'Zero-Shot Prompting',
          domain: 'Acute Clinical Notes',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'No papers in this review evaluate ungrounded zero-shot prompting directly on noisy acute notes.',
        },
        {
          method: 'Zero-Shot Prompting',
          domain: 'Multilingual Triage',
          paperIds: ['smp-1'],
          status: 'sparse',
          cellNote: 'Single translated-vignette study showing a 29-point drop in Swahili.',
        },
        {
          method: 'Zero-Shot Prompting',
          domain: 'Longitudinal EHR',
          paperIds: ['smp-4'],
          status: 'sparse',
          cellNote: 'Timeline prompting helps early visits but drifts beyond 15 encounters.',
        },
        {
          method: 'Retrieval-Augmented Generation',
          domain: 'Medical Exam Benchmarks',
          paperIds: ['smp-6'],
          status: 'sparse',
          cellNote: 'Well-established baseline gain on English MedQA/PubMedQA.',
        },
        {
          method: 'Retrieval-Augmented Generation',
          domain: 'Acute Clinical Notes',
          paperIds: ['smp-2'],
          status: 'sparse',
          cellNote: 'Strong hallucination reduction on English ED notes, limited to one US center.',
        },
        {
          method: 'Retrieval-Augmented Generation',
          domain: 'Multilingual Triage',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote:
            'High-value empty intersection: RAG lowers hallucinations in English [2], yet zero papers test cross-lingual guideline retrieval for low-resource triage [1][5].',
        },
        {
          method: 'Retrieval-Augmented Generation',
          domain: 'Longitudinal EHR',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote:
            'Empty intersection: temporal retrieval over multi-visit histories directly addresses the 15-visit attention drift reported in [4].',
        },
        {
          method: 'LoRA Fine-Tuning',
          domain: 'Medical Exam Benchmarks',
          paperIds: ['smp-3'],
          status: 'sparse',
          cellNote: 'Strong exam scores in Spanish/Portuguese, weak transfer to dialogue.',
        },
        {
          method: 'LoRA Fine-Tuning',
          domain: 'Acute Clinical Notes',
          paperIds: ['smp-7'],
          status: 'sparse',
          cellNote: 'Effective for English ICD-10 coding on structured hospital templates.',
        },
        {
          method: 'LoRA Fine-Tuning',
          domain: 'Multilingual Triage',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote:
            'Low-resource languages lack curated corpora for standard LoRA, creating a need for data-efficient or synthetic clinical adaptation.',
        },
        {
          method: 'LoRA Fine-Tuning',
          domain: 'Longitudinal EHR',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'No studies evaluate parameter-efficient adaptation on multi-visit clinical trajectories.',
        },
        {
          method: 'Cross-Lingual Distillation',
          domain: 'Medical Exam Benchmarks',
          paperIds: [],
          status: 'not_applicable',
          cellNote: 'Standard exams are lower priority for edge-oriented distillation compared to live triage.',
        },
        {
          method: 'Cross-Lingual Distillation',
          domain: 'Acute Clinical Notes',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Distilled compact models have not been validated on unstructured bilingual clinic handoffs.',
        },
        {
          method: 'Cross-Lingual Distillation',
          domain: 'Multilingual Triage',
          paperIds: ['smp-5'],
          status: 'sparse',
          cellNote: 'Emerging single study in Wolof/Hausa with fast edge inference but comorbidity calibration gaps.',
        },
        {
          method: 'Cross-Lingual Distillation',
          domain: 'Longitudinal EHR',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Zero papers examine how compact distilled multilingual models track chronic conditions across visits.',
        },
      ],
      recurringLimitations: [
        {
          id: 'smp-lim-1',
          theme: 'Synthetic or Exam-Only Evaluation Benchmarks',
          summary:
            'Four studies rely on translated vignettes or static multiple-choice medical board exams rather than authentic bilingual outpatient conversations.',
          citedPaperIds: ['smp-1', 'smp-3', 'smp-6', 'smp-8'],
        },
        {
          id: 'smp-lim-2',
          theme: 'Single-Center English Clinical Data Bias',
          summary:
            'Real clinical note benchmarks remain anchored to US English hospital templates (e.g., MIMIC-IV or single academic EDs), missing regional disease priors and formularies.',
          citedPaperIds: ['smp-2', 'smp-4', 'smp-7'],
        },
        {
          id: 'smp-lim-3',
          theme: 'Failure Across Multi-Visit Longitudinal Trajectories',
          summary:
            'Models lose calibration or omit conflicting lab/medication changes once patient records span repeat encounters and chronic comorbidities.',
          citedPaperIds: ['smp-4', 'smp-5', 'smp-6', 'smp-7'],
        },
      ],
      tensions: [
        {
          id: 'smp-ten-1',
          topic: 'Edge Latency vs. Diagnostic Calibration',
          sideA:
            'Cross-lingual distillation into 3B models achieves sub-400ms rural deployment latency.',
          sideB:
            'Compact distilled models suffer higher factual calibration errors on chronic comorbidities without external protocol verification.',
          implication:
            'Combining lightweight local retrieval with distilled edge models could resolve both latency and factual grounding.',
          citedPaperIds: ['smp-5', 'smp-2', 'smp-8'],
        },
        {
          id: 'smp-ten-2',
          topic: 'Supervised Fine-Tuning Gains vs. Dialogue Generalization',
          sideA:
            'LoRA adaptation consistently outperforms zero-shot prompting on structured medical licensing questions and standardized discharge templates.',
          sideB:
            'Fine-tuned models overfit to formal exam stems and clean templates, degrading sharply on noisy, code-switched outpatient notes.',
          implication:
            'Evaluation suites must pair exam scores with authentic colloquial clinical transcripts before claiming deployment readiness.',
          citedPaperIds: ['smp-3', 'smp-7', 'smp-1'],
        },
      ],
      gaps: [
        {
          id: 'sample-gap-1',
          rank: 1,
          title: 'Guideline-Grounded Cross-Lingual RAG for Low-Resource Clinical Triage',
          gapType: 'Methodological Transfer',
          existingCoverageSummary:
            'Protocol-grounded retrieval reduces unsupported advice by 47% on English emergency notes, while multilingual triage studies rely on ungrounded zero-shot prompting or compact distillation without guideline verification.',
          missingPiece:
            'No paper evaluates cross-lingual dense or hybrid retrieval connecting colloquial low-resource symptom reports (including code-switching) to regional ministry-of-health clinical guidelines.',
          rationale:
            'Multiple studies explicitly flag missing regional disease priors and inability to verify distilled outputs against updated local protocols—a weakness RAG directly solves in English settings.',
          suggestedQuestion:
            'Does cross-lingual retrieval over regional clinical guidelines close the diagnostic accuracy and calibration gap for code-switched Swahili and Hindi triage dialogues without supervised fine-tuning?',
          citedPaperIds: ['smp-1', 'smp-2', 'smp-5'],
          targetMethod: 'Retrieval-Augmented Generation',
          targetDomain: 'Multilingual Triage',
          evidenceBasis:
            '0 papers at this intersection · Cited as an explicit limitation across 3 papers',
        },
        {
          id: 'sample-gap-2',
          rank: 2,
          title: 'Temporal Retrieval Over Multi-Visit Longitudinal EHR Histories',
          gapType: 'Unresolved Limitation',
          existingCoverageSummary:
            'Longitudinal summarization currently depends on long-context temporal prompting over English MIMIC-IV histories, whereas RAG benchmarks focus on static single-question medical exams or single-visit emergency notes.',
          missingPiece:
            'There is no systematic study of time-aware retrieval and conflict reconciliation across 15+ patient encounters where prior lab trends and medication changes contradict current notes.',
          rationale:
            'Both longitudinal prompting and textbook RAG studies independently report failure when reconciling multi-visit or contradictory historical measurements.',
          suggestedQuestion:
            'How does chronologically indexed retrieval with explicit conflict detection compare against long-context prompting for medication safety across 15+ longitudinal visits?',
          citedPaperIds: ['smp-4', 'smp-6', 'smp-7'],
          targetMethod: 'Retrieval-Augmented Generation',
          targetDomain: 'Longitudinal EHR',
          evidenceBasis:
            '0 papers at this intersection · Context-drift and temporal conflict flagged in 3 papers',
        },
        {
          id: 'sample-gap-3',
          rank: 3,
          title: 'Authentic Code-Switched Outpatient Evaluation Beyond Translated Exams',
          gapType: 'Under-Evaluated Domain',
          existingCoverageSummary:
            'LoRA fine-tuning and calibration benchmarks concentrate heavily on clean, static multiple-choice exams or machine-translated vignettes.',
          missingPiece:
            'Empirical validation on real, noisy outpatient dialogue transcripts featuring bilingual code-switching and non-Western epidemiological baselines remains virtually absent.',
          rationale:
            'Papers achieving high exam accuracy explicitly warn that gains do not transfer to informal outpatient dialogues or regional formularies.',
          suggestedQuestion:
            'How sharply do LoRA-adapted clinical models degrade when moving from standardized non-English licensing exams to authentic code-switched outpatient triage notes?',
          citedPaperIds: ['smp-1', 'smp-3', 'smp-8'],
          targetMethod: 'LoRA Fine-Tuning',
          targetDomain: 'Multilingual Triage',
          evidenceBasis:
            '0 papers at this intersection · Exam-to-clinic gap cited in 3 papers',
        },
        {
          id: 'sample-gap-4',
          rank: 4,
          title: 'Multi-Visit Comorbidity Calibration in Edge-Distilled Multilingual Models',
          gapType: 'Cross-Setting Generalization',
          existingCoverageSummary:
            'Cross-lingual distillation enables sub-400ms rural maternal triage on edge hardware, but only for isolated single-turn consultations.',
          missingPiece:
            'No work investigates whether compact distilled models can retain reliable uncertainty calibration when incorporating prior visit histories and chronic comorbidities.',
          rationale:
            'Rural primary care clinics operate on constrained devices yet manage longitudinal chronic care, leaving a direct gap between edge-distillation speed and longitudinal safety.',
          suggestedQuestion:
            'Can lightweight structured patient-state summaries preserve diagnostic calibration in 3B distilled multilingual models across multi-visit chronic care?',
          citedPaperIds: ['smp-5', 'smp-4', 'smp-8'],
          targetMethod: 'Cross-Lingual Distillation',
          targetDomain: 'Longitudinal EHR',
          evidenceBasis:
            '0 papers at this intersection · Calibration under comorbidities noted in 2 papers',
        },
      ],
    },
  },
  {
    id: 'sample-solid-state-batteries',
    title: 'Solid-State Battery Degradation Modeling',
    researchQuestion:
      'Which chemo-mechanical failure mechanisms in sulfide solid-state batteries lack validated multi-scale predictive models under realistic stack pressures?',
    createdAt: '2026-11-28T16:10:00.000Z',
    updatedAt: '2026-12-09T11:05:00.000Z',
    shortlistedGapIds: ['bat-gap-1'],
    notesByGapId: {},
    papers: [
      {
        id: 'bat-1',
        title:
          'Phase-Field Modeling of Lithium Filament Propagation in Polycrystalline Sulfide Electrolytes',
        authors: ['R. Narayanan', 'K. Vogt', 'S. Li'],
        year: 2025,
        venue: 'Journal of the Electrochemical Society',
        abstract:
          'A coupled electro-chemo-mechanical phase-field framework predicts dendrite propagation along grain boundaries in Li6PS5Cl under high current densities. Simulations assume isothermal operation and require 38 GPU-hours per single 10-cycle run.',
        citationCount: 49,
        source: 'openalex',
        classification: {
          methodCategory: 'Continuum Phase-Field',
          domainCategory: 'Dendrite Nucleation',
          datasetOrSetting: 'Polycrystalline Li6PS5Cl 2D/3D microstructures',
          keyFinding:
            'Grain boundary fracture toughness dominates lithium filament initiation above 2.5 mA/cm².',
          limitations: [
            'Assumes isothermal conditions, ignoring fast-charge thermal gradients',
            'Prohibitively expensive to run beyond 10 charge-discharge cycles',
          ],
        },
      },
      {
        id: 'bat-2',
        title:
          'Physics-Informed Neural Networks for Capacity Fade Prediction Under Variable Stack Pressure',
        authors: ['E. Cho', 'M. Bergmann'],
        year: 2025,
        venue: 'Nature Energy',
        abstract:
          'Embedding Butler-Volmer and mechanical stress constraints into neural surrogates reduces 500-cycle capacity fade prediction error by 34% compared to black-box LSTMs. Training data comes solely from coin cells cycled under constant laboratory pressures above 25 MPa.',
        citationCount: 83,
        source: 'crossref',
        classification: {
          methodCategory: 'Physics-Informed ML',
          domainCategory: 'Multi-Year Cycle Life',
          datasetOrSetting: 'Coin-cell cycling curves at 25–50 MPa stack pressure',
          keyFinding:
            'Physics-constrained neural surrogates extrapolate 500-cycle fade far better than unconstrained sequence models.',
          limitations: [
            'Validated only at impractical >25 MPa coin-cell pressures, not automotive <2 MPa pouch cells',
            'Treats cathode-electrolyte interface cracking as an aggregated lumped resistance',
          ],
        },
      },
      {
        id: 'bat-3',
        title:
          'Equivariant Graph Neural Potentials for Interfacial Decomposition at Sulfide-Cathode Boundaries',
        authors: ['D. K. Morales', 'T. Sato', 'H. Xu'],
        year: 2024,
        venue: 'npj Computational Materials',
        abstract:
          'We train an E(3)-equivariant interatomic potential on DFT trajectories of NMC811/Li6PS5Cl interfaces, resolving nanoscale space-charge layers and sulfur oxidation over 5 nanoseconds. Coupling atomistic outputs to continuum mechanical delamination remains unaddressed.',
        citationCount: 64,
        source: 'openalex',
        classification: {
          methodCategory: 'Graph Neural Potentials',
          domainCategory: 'Cathode Interface Cracking',
          datasetOrSetting: 'DFT trajectories of NMC811 / argyrodite interfaces',
          keyFinding:
            'Equivariant GNN potentials capture sulfide oxidation kinetics at near-DFT accuracy across nanosecond timescales.',
          limitations: [
            'Restricted to nanosecond atomistic scales without bridging to micron-scale mechanical cracking',
            'Does not model cycling-induced thermal ramp rates',
          ],
        },
      },
      {
        id: 'bat-4',
        title:
          'Operando Electrochemical Impedance Spectroscopy Feature Extraction for Early Short-Circuit Detection',
        authors: ['P. Kowalski', 'N. Al-Hashimi'],
        year: 2026,
        venue: 'ACS Energy Letters',
        abstract:
          'Distribution of relaxation times (DRT) computed from operando EIS detects incipient lithium void formation 18 cycles before catastrophic shorting in pouch cells at 5 MPa. Feature attribution struggles to separate anode voiding from cathode contact loss simultaneously.',
        citationCount: 19,
        source: 'crossref',
        classification: {
          methodCategory: 'Operando Impedance Analysis',
          domainCategory: 'Dendrite Nucleation',
          datasetOrSetting: 'Multilayer pouch cells at 5 MPa stack pressure',
          keyFinding:
            'Operando DRT signatures warn of incipient dendrite shorting 18 cycles in advance.',
          limitations: [
            'Cannot cleanly decouple concurrent cathode delamination from anode lithium voiding',
            'Lacks a coupled physics-informed surrogate to forecast remaining useful life',
          ],
        },
      },
      {
        id: 'bat-5',
        title:
          'Continuum Chemo-Mechanical Simulation of Cathode Particle Micro-Cracking in Composite Electrodes',
        authors: ['L. Vermeulen', 'J. Park'],
        year: 2024,
        venue: 'Journal of Power Sources',
        abstract:
          'Finite-element cohesive zone modeling quantifies contact loss between NMC secondary particles and sulfide electrolytes during 1C cycling. Models rely on static literature elastic moduli and ignore interphase chemical softening.',
        citationCount: 41,
        source: 'openalex',
        classification: {
          methodCategory: 'Continuum Phase-Field',
          domainCategory: 'Cathode Interface Cracking',
          datasetOrSetting: 'Composite NMC / sulfide cathode finite-element meshes',
          keyFinding:
            'Anisotropic cathode volume expansion drives irreversible interfacial contact loss within 20 cycles.',
          limitations: [
            'Uses static elastic constants rather than dynamically evolving decomposed interphase properties',
            'Not validated under fast-charge (>3C) Joule heating',
          ],
        },
      },
      {
        id: 'bat-6',
        title:
          'Thermal-Electrochemical Surrogate Modeling of Fast-Charging Solid-State Pouch Cells',
        authors: ['A. R. Banerjee', 'F. Klein'],
        year: 2025,
        venue: 'arXiv (cond-mat.mtrl-sci)',
        abstract:
          'Physics-informed Fourier neural operators accelerate 3D thermal field estimation during 4C charging by 120x relative to finite-element solvers. Degradation is modeled purely via Arrhenius resistance growth without capturing mechanical fracture.',
        url: 'https://arxiv.org/abs/2503.08192',
        citationCount: 22,
        source: 'arxiv',
        classification: {
          methodCategory: 'Physics-Informed ML',
          domainCategory: 'Fast-Charge Thermal Aging',
          datasetOrSetting: '3D pouch-cell 4C fast-charge thermal simulations',
          keyFinding:
            'Neural operators predict 3D fast-charge thermal hotspots 120x faster than FEM.',
          limitations: [
            'Omits grain-boundary dendrite nucleation and interfacial delamination coupling',
            'Trained on synthetic FEM data without operando impedance validation',
          ],
        },
      },
    ],
    analysis: {
      generatedAt: '2026-12-09T11:05:00.000Z',
      corpusPaperIds: ['bat-1', 'bat-2', 'bat-3', 'bat-4', 'bat-5', 'bat-6'],
      synthesisSummary:
        'Modeling efforts split cleanly along length-scale silos: atomistic GNN potentials resolve nanoscale interphase chemistry, continuum solvers capture single-mechanism fracture at high compute cost, and physics-informed ML predicts macro fade or heat—leaving coupled multi-mechanism aging under low automotive stack pressure (<5 MPa) largely uncharted.',
      methods: [
        'Continuum Phase-Field',
        'Physics-Informed ML',
        'Graph Neural Potentials',
        'Operando Impedance Analysis',
      ],
      domains: [
        'Dendrite Nucleation',
        'Cathode Interface Cracking',
        'Fast-Charge Thermal Aging',
        'Multi-Year Cycle Life',
      ],
      matrixCells: [
        {
          method: 'Continuum Phase-Field',
          domain: 'Dendrite Nucleation',
          paperIds: ['bat-1'],
          status: 'sparse',
          cellNote: 'High physical fidelity for grain-boundary dendrites, but isothermal and slow.',
        },
        {
          method: 'Continuum Phase-Field',
          domain: 'Cathode Interface Cracking',
          paperIds: ['bat-5'],
          status: 'sparse',
          cellNote: 'Captures mechanical delamination using static moduli without chemical softening.',
        },
        {
          method: 'Continuum Phase-Field',
          domain: 'Fast-Charge Thermal Aging',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Isothermal assumptions leave coupled thermal-mechanical fracture during >3C charging unmodeled.',
        },
        {
          method: 'Continuum Phase-Field',
          domain: 'Multi-Year Cycle Life',
          paperIds: [],
          status: 'not_applicable',
          cellNote: 'Direct continuum simulation is computationally intractable across 500+ cycles without surrogates.',
        },
        {
          method: 'Physics-Informed ML',
          domain: 'Dendrite Nucleation',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'High-impact gap: training PINNs on phase-field + operando DRT data could predict dendrite onset rapidly.',
        },
        {
          method: 'Physics-Informed ML',
          domain: 'Cathode Interface Cracking',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Current PINNs lump cathode cracking into aggregate resistance instead of spatial contact loss.',
        },
        {
          method: 'Physics-Informed ML',
          domain: 'Fast-Charge Thermal Aging',
          paperIds: ['bat-6'],
          status: 'sparse',
          cellNote: 'Fast 3D thermal prediction, lacks mechanical degradation feedback.',
        },
        {
          method: 'Physics-Informed ML',
          domain: 'Multi-Year Cycle Life',
          paperIds: ['bat-2'],
          status: 'sparse',
          cellNote: 'Accurate 500-cycle extrapolation, but restricted to high coin-cell pressures (>25 MPa).',
        },
        {
          method: 'Graph Neural Potentials',
          domain: 'Dendrite Nucleation',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Atomistic GNN potentials have not yet parameterized lithium creep/void kinetics at low pressure.',
        },
        {
          method: 'Graph Neural Potentials',
          domain: 'Cathode Interface Cracking',
          paperIds: ['bat-3'],
          status: 'sparse',
          cellNote: 'Resolving nanoscale chemical decomposition, but uncoupled from continuum fracture mechanics.',
        },
        {
          method: 'Graph Neural Potentials',
          domain: 'Fast-Charge Thermal Aging',
          paperIds: [],
          status: 'not_applicable',
          cellNote: 'Cell-scale Joule heating operates far beyond atomistic MD length scales.',
        },
        {
          method: 'Graph Neural Potentials',
          domain: 'Multi-Year Cycle Life',
          paperIds: [],
          status: 'not_applicable',
          cellNote: 'Multi-year cycling requires coarse-grained surrogates rather than direct MD.',
        },
        {
          method: 'Operando Impedance Analysis',
          domain: 'Dendrite Nucleation',
          paperIds: ['bat-4'],
          status: 'sparse',
          cellNote: 'Promising 18-cycle early warning in 5 MPa pouch cells, needs decoupling from cathode loss.',
        },
        {
          method: 'Operando Impedance Analysis',
          domain: 'Cathode Interface Cracking',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'DRT deconvolution separating cathode delamination from anode voiding remains unresolved.',
        },
        {
          method: 'Operando Impedance Analysis',
          domain: 'Fast-Charge Thermal Aging',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Real-time impedance diagnostics have not been integrated with fast-charge thermal surrogates.',
        },
        {
          method: 'Operando Impedance Analysis',
          domain: 'Multi-Year Cycle Life',
          paperIds: [],
          status: 'gap_opportunity',
          cellNote: 'Operando EIS markers are rarely assimilated into long-horizon remaining-useful-life models.',
        },
      ],
      recurringLimitations: [
        {
          id: 'bat-lim-1',
          theme: 'Disconnected Atomistic, Continuum & Cell Scales',
          summary:
            'DFT/GNN interfacial chemistry, micron-scale fracture mechanics, and 500-cycle ML surrogates operate in separate pipelines without parameter handoff.',
          citedPaperIds: ['bat-1', 'bat-3', 'bat-5'],
        },
        {
          id: 'bat-lim-2',
          theme: 'Unrealistic High Stack Pressure Coin-Cell Baselines',
          summary:
            'Long-cycle ML datasets assume >25 MPa laboratory pressures, whereas commercial pouch cells must operate below 5 MPa where voiding accelerates.',
          citedPaperIds: ['bat-2', 'bat-4'],
        },
      ],
      tensions: [
        {
          id: 'bat-ten-1',
          topic: 'Mechanistic Fidelity vs. Multi-Cycle Speed',
          sideA:
            'Continuum phase-field models capture grain-boundary fracture mechanics accurately.',
          sideB:
            '38 GPU-hours per 10 cycles makes direct phase-field unusable for 500-cycle battery management or design sweeps.',
          implication:
            'Operator-learning surrogates trained on targeted phase-field runs and calibrated by operando EIS can bridge the gap.',
          citedPaperIds: ['bat-1', 'bat-2', 'bat-6'],
        },
      ],
      gaps: [
        {
          id: 'bat-gap-1',
          rank: 1,
          title: 'Operando-EIS-Assimilated Physics-Informed Surrogates for Low-Pressure Dendrite Onset',
          gapType: 'Methodological Transfer',
          existingCoverageSummary:
            'Phase-field solvers capture dendrite initiation slowly, while operando DRT flags void formation 18 cycles early in 5 MPa pouch cells and PINNs predict fade at >25 MPa.',
          missingPiece:
            'No framework assimilates live operando DRT impedance signatures into a physics-informed neural surrogate trained on phase-field mechanics to predict dendrite shorting under <5 MPa automotive pressures.',
          rationale:
            'Directly resolves the speed bottleneck of phase-field models and the diagnostic-only limitation of operando EIS.',
          suggestedQuestion:
            'Can a physics-informed neural operator conditioned on operando DRT impedance predict lithium dendrite onset and remaining useful life in <5 MPa sulfide pouch cells?',
          citedPaperIds: ['bat-1', 'bat-2', 'bat-4'],
          targetMethod: 'Physics-Informed ML',
          targetDomain: 'Dendrite Nucleation',
          evidenceBasis:
            '0 papers at this intersection · Cited across 3 complementary studies',
        },
        {
          id: 'bat-gap-2',
          rank: 2,
          title: 'Atomistic-to-Continuum Coupling of Chemically Softened Cathode Interfaces',
          gapType: 'Unresolved Limitation',
          existingCoverageSummary:
            'Equivariant GNN potentials resolve nanoscale sulfide oxidation while finite-element models simulate cathode particle cracking using static elastic constants.',
          missingPiece:
            'Dynamic mechanical moduli extracted from GNN-simulated decomposed interphases have not been coupled into continuum cohesive-zone models of cathode contact loss.',
          rationale:
            'Both atomistic and continuum papers explicitly identify the missing cross-scale handoff as their primary source of prediction error.',
          suggestedQuestion:
            'How significantly does passing GNN-predicted interphase softening moduli into continuum fracture simulations alter predicted cathode contact loss during cycling?',
          citedPaperIds: ['bat-3', 'bat-5'],
          targetMethod: 'Continuum Phase-Field',
          targetDomain: 'Cathode Interface Cracking',
          evidenceBasis:
            '1 paper with static moduli · Cross-scale handoff missing across 2 papers',
        },
        {
          id: 'bat-gap-3',
          rank: 3,
          title: 'Coupled Thermal-Mechanical Fracture Modeling Under >3C Fast Charging',
          gapType: 'Under-Evaluated Domain',
          existingCoverageSummary:
            'Fast-charge neural operators model 3D Joule heating without fracture, while phase-field dendrite and cathode-cracking models assume isothermal conditions.',
          missingPiece:
            'Non-isothermal chemo-mechanical simulations evaluating how fast-charge thermal gradients accelerate localized dendrite penetration and interfacial delamination remain absent.',
          rationale:
            'Fast charging is the primary automotive bottleneck yet neither thermal surrogates nor fracture solvers model the coupled regime.',
          suggestedQuestion:
            'To what extent do 3C–4C internal thermal gradients lower the critical current density for grain-boundary dendrite nucleation in sulfide electrolytes?',
          citedPaperIds: ['bat-1', 'bat-5', 'bat-6'],
          targetMethod: 'Continuum Phase-Field',
          targetDomain: 'Fast-Charge Thermal Aging',
          evidenceBasis:
            '0 papers at this intersection · Isothermal assumption flagged in 3 papers',
        },
      ],
    },
  },
];
