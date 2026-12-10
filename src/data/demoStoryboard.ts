import type {
  ActiveTab,
  ExpandedQueryAngle,
  Paper,
  ProposalBrief,
} from '../types.ts';

export type DemoCorpusMode = 'search' | 'links' | 'pdf' | 'bibtex';
export type DemoGapsSubView = 'gaps' | 'limitations' | 'tensions';

export interface DemoScene {
  id: string;
  durationSec: number;
  kicker: string;
  headline: string;
  subline: string;
  tab: ActiveTab;
  corpusMode?: DemoCorpusMode;
  showExpandedAngles?: boolean;
  showSearchResults?: boolean;
  openCompareModal?: boolean;
  focusMatrixCell?: { method: string; domain: string } | null;
  showInlineVerification?: boolean;
  gapsSubView?: DemoGapsSubView;
  inspectPaperId?: string | null;
  openProposalModal?: boolean;
  scrollY?: number;
}

export const DEMO_SEARCH_QUERY = 'clinical llm low resource languages';

export const DEMO_EXPANDED_ANGLES: ExpandedQueryAngle[] = [
  {
    label: 'Canonical Terms',
    query: 'clinical large language models multilingual healthcare',
    rationale: 'Captures core biomedical NLP papers across standard medical journals.',
  },
  {
    label: 'Methodological Angle',
    query: 'cross-lingual retrieval augmented generation medical triage',
    rationale: 'Finds RAG and knowledge-grounding architectures transferable to clinical care.',
  },
  {
    label: 'Adjacent Synonyms',
    query: 'code-switched patient dialogue decision support LMIC',
    rationale: 'Surfaces global-health and human-centered studies using non-NLP terminology.',
  },
  {
    label: 'Limitations & Benchmarks',
    query: 'medical llm calibration bias non-english clinical evaluation',
    rationale: 'Highlights error analyses and evaluation gaps across regional disease baselines.',
  },
];

export const DEMO_SEARCH_HITS: Paper[] = [
  {
    id: 'demo-hit-1',
    title:
      'Cross-Lingual Retrieval of Regional Maternal Care Guidelines for Swahili Primary Clinics',
    authors: ['B. Odhiambo', 'S. K. Mehta', 'E. Lind'],
    year: 2026,
    venue: 'Journal of Global Digital Health',
    abstract:
      'Evaluates hybrid dense-lexical retrieval over Ministry of Health clinical protocols for bilingual English-Swahili nurse consultations, cutting unsupported dosage suggestions by 41%.',
    citationCount: 18,
    source: 'openalex',
  },
  {
    id: 'demo-hit-2',
    title:
      'Code-Switched Outpatient Triage Corpus for Low-Resource Clinical Language Evaluation',
    authors: ['R. Adeyemi', 'L. Fernandez'],
    year: 2025,
    venue: 'arXiv (cs.CL)',
    abstract:
      'Introduces 2,400 anonymized code-switched outpatient intake dialogues spanning Yoruba, Swahili, and Hindi with clinician-verified differential triage labels.',
    citationCount: 31,
    source: 'arxiv',
  },
  {
    id: 'demo-hit-3',
    title:
      'Evaluating Temporal Consistency of Medical LLMs Across Multi-Year Chronic Care Records',
    authors: ['M. Nakamura', 'D. Patel'],
    year: 2025,
    venue: 'JAMIA Open',
    abstract:
      'Audits medication conflict detection over 20+ longitudinal visits, demonstrating sharp recall decay without chronological retrieval indexing.',
    citationCount: 24,
    source: 'europepmc',
  },
];

export const DEMO_PROPOSAL_BRIEF: ProposalBrief = {
  generatedAt: '2026-12-10T12:00:00.000Z',
  gapIds: ['sample-gap-1'],
  title:
    'Guideline-Grounded Cross-Lingual Retrieval for Code-Switched Low-Resource Clinical Triage',
  problemStatement:
    'Medical language models show sharp accuracy and calibration drops when moving from English medical exams [8] to low-resource symptom descriptions [1]. While protocol-grounded retrieval halves unsupported treatment suggestions in English emergency departments [2], rural multilingual models rely on ungrounded prompting or edge distillation without regional guideline verification [5].',
  literatureSynthesis:
    'Existing literature concentrates on static English or high-resource exam benchmarks [3][6][8] and single-center US clinical templates [2][7]. Across our 8-paper corpus, zero studies combine cross-lingual retrieval with regional clinical guidelines for authentic multilingual triage, even though three independent studies [1][2][5] flag missing regional disease priors and code-switched terminology as primary failure modes.',
  proposedMethodology:
    'Construct a bilingual dense-lexical retrieval pipeline indexing regional Ministry of Health triage protocols alongside a lightweight 3B–8B multilingual generator. Evaluate zero-shot prompting [1], edge-distilled baselines [5], and protocol-grounded cross-lingual RAG under identical symptom ambiguity and code-switching conditions.',
  evaluationPlan:
    'Measure diagnostic accuracy, citation faithfulness against official protocol clauses, Expected Calibration Error (ECE), and clinician-rated safety across colloquial Swahili-English and Hindi-English outpatient vignettes, stratifying single-turn visits versus multi-comorbidity cases.',
  expectedContribution:
    'Delivers the first systematic evaluation of cross-lingual protocol retrieval in low-resource triage, testing whether lightweight retrieval closes the 29-point multilingual accuracy gap [1] without requiring scarce supervised fine-tuning corpora [3].',
};

export const DEMO_SCENES: DemoScene[] = [
  {
    id: 'opening',
    durationSec: 10,
    kicker: 'Lacuna · Free AI Research Gap Finder',
    headline: 'Uncover unexplored research gaps in minutes—not hours',
    subline:
      'Gather papers across free scholarly indexes, PDFs, and bookmarks, then classify patterns automatically.',
    tab: 'corpus',
    corpusMode: 'search',
    scrollY: 0,
  },
  {
    id: 'expand-keywords',
    durationSec: 13,
    kicker: '01 · Escape Keyword Blind Spots',
    headline: 'Expand any plain-English question into 4 scholarly angles',
    subline:
      'Break out of narrow keyword searches with canonical, methodological, synonym, and benchmark queries.',
    tab: 'corpus',
    corpusMode: 'search',
    showExpandedAngles: true,
    scrollY: 0,
  },
  {
    id: 'federated-search',
    durationSec: 11,
    kicker: '02 · Four Free Academic Databases',
    headline: 'Search OpenAlex, arXiv, Crossref & Europe PMC together',
    subline:
      'Results are deduplicated automatically by DOI and title—zero API bills or subscriptions.',
    tab: 'corpus',
    corpusMode: 'search',
    showExpandedAngles: true,
    showSearchResults: true,
    scrollY: 240,
  },
  {
    id: 'links-import',
    durationSec: 6,
    kicker: '03 · Unified Ingestion',
    headline: 'Paste bookmarked DOIs, arXiv URLs, or titles in bulk',
    subline:
      'Automatically fetch metadata and abstracts from scattered browser bookmarks.',
    tab: 'corpus',
    corpusMode: 'links',
    scrollY: 0,
  },
  {
    id: 'pdf-import',
    durationSec: 6,
    kicker: '03 · Unified Ingestion',
    headline: 'Drop local PDFs for direct method & limitation extraction',
    subline:
      'Free-tier Gemini AI reads uploaded PDFs to extract findings and author-stated limitations.',
    tab: 'corpus',
    corpusMode: 'pdf',
    scrollY: 0,
  },
  {
    id: 'compare-modal',
    durationSec: 12,
    kicker: '04 · Replace Manual Spreadsheets',
    headline: 'Compare papers side-by-side across methods, datasets & gaps',
    subline:
      'Inspect structured findings and limitations column-by-column in one click.',
    tab: 'corpus',
    corpusMode: 'search',
    openCompareModal: true,
    scrollY: 0,
  },
  {
    id: 'coverage-matrix',
    durationSec: 13,
    kicker: '05 · Method × Domain Coverage Matrix',
    headline: 'See crowded clusters vs. unexplored blind spots at a glance',
    subline:
      'Dense lapis cells track existing coverage while highlighted ochre cells flag open gaps.',
    tab: 'matrix',
    focusMatrixCell: {
      method: 'Retrieval-Augmented Generation',
      domain: 'Multilingual Triage',
    },
    scrollY: 0,
  },
  {
    id: 'live-verify-cell',
    durationSec: 11,
    kicker: '06 · Inline Live Gap Verification',
    headline: 'Verify any empty cell against external databases on the spot',
    subline:
      'Confirm whether broader literature covers an intersection—or pull newly found papers straight in.',
    tab: 'matrix',
    focusMatrixCell: {
      method: 'Retrieval-Augmented Generation',
      domain: 'Multilingual Triage',
    },
    showInlineVerification: true,
    scrollY: 160,
  },
  {
    id: 'ranked-gaps',
    durationSec: 10,
    kicker: '07 · Citation-Backed Research Gaps',
    headline: 'Ranked gap briefs grounded in your exact cited papers',
    subline:
      'Every proposal pairs existing coverage, missing pieces, and starter research questions.',
    tab: 'gaps',
    gapsSubView: 'gaps',
    scrollY: 0,
  },
  {
    id: 'paper-drawer',
    durationSec: 9,
    kicker: '07 · Verifiable Evidence Trail',
    headline: 'Click any [n] citation to inspect limitations & reclassify live',
    subline:
      'Adjust any paper’s method or domain and watch the coverage matrix recalculate immediately.',
    tab: 'gaps',
    gapsSubView: 'gaps',
    inspectPaperId: 'smp-1',
    scrollY: 0,
  },
  {
    id: 'limitations-tensions',
    durationSec: 9,
    kicker: '08 · Cross-Paper Patterns',
    headline: 'Cluster recurring limitations & competing trade-offs',
    subline:
      'Surface the exact structural bottlenecks cited repeatedly across your corpus.',
    tab: 'gaps',
    gapsSubView: 'tensions',
    scrollY: 0,
  },
  {
    id: 'proposal-brief',
    durationSec: 10,
    kicker: '09 · Advisor-Ready Proposal Draft & Exports',
    headline: 'Turn shortlisted gaps into a 1-page citation-grounded pitch',
    subline:
      '100% free · Saved locally in your browser · Export to Markdown, CSV, BibTeX, or JSON.',
    tab: 'gaps',
    gapsSubView: 'gaps',
    openProposalModal: true,
    scrollY: 0,
  },
];

export const TOTAL_DEMO_SECONDS = DEMO_SCENES.reduce(
  (sum, s) => sum + s.durationSec,
  0
);
