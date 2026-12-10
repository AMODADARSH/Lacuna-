export type PaperSource =
  | 'openalex'
  | 'arxiv'
  | 'crossref'
  | 'europepmc'
  | 'pdf'
  | 'bibtex'
  | 'link'
  | 'manual';

export interface PaperClassification {
  methodCategory: string;
  domainCategory: string;
  datasetOrSetting: string;
  keyFinding: string;
  limitations: string[];
}

export interface Paper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string;
  abstract: string;
  doi?: string;
  url?: string;
  pdfUrl?: string;
  citationCount?: number;
  source: PaperSource;
  classification?: PaperClassification;
  userNotes?: string;
}

export type MatrixCellStatus =
  | 'covered'
  | 'sparse'
  | 'gap_opportunity'
  | 'not_applicable';

export interface MatrixCell {
  method: string;
  domain: string;
  paperIds: string[];
  status: MatrixCellStatus;
  cellNote: string;
}

export type GapType =
  | 'Methodological Transfer'
  | 'Under-Evaluated Domain'
  | 'Unresolved Limitation'
  | 'Cross-Setting Generalization';

export interface ResearchGap {
  id: string;
  rank: number;
  title: string;
  gapType: GapType;
  existingCoverageSummary: string;
  missingPiece: string;
  rationale: string;
  suggestedQuestion: string;
  citedPaperIds: string[];
  targetMethod: string;
  targetDomain: string;
  evidenceBasis: string;
}

export interface LimitationCluster {
  id: string;
  theme: string;
  summary: string;
  citedPaperIds: string[];
}

export interface ResearchTension {
  id: string;
  topic: string;
  sideA: string;
  sideB: string;
  implication: string;
  citedPaperIds: string[];
}

export interface ProposalBrief {
  generatedAt: string;
  gapIds: string[];
  title: string;
  problemStatement: string;
  literatureSynthesis: string;
  proposedMethodology: string;
  evaluationPlan: string;
  expectedContribution: string;
}

export interface GapAnalysisResult {
  generatedAt: string;
  corpusPaperIds: string[];
  methods: string[];
  domains: string[];
  matrixCells: MatrixCell[];
  gaps: ResearchGap[];
  recurringLimitations?: LimitationCluster[];
  tensions?: ResearchTension[];
  synthesisSummary: string;
}

export interface ResearchReview {
  id: string;
  title: string;
  researchQuestion: string;
  createdAt: string;
  updatedAt: string;
  papers: Paper[];
  analysis: GapAnalysisResult | null;
  shortlistedGapIds: string[];
  notesByGapId: Record<string, string>;
  proposalBrief?: ProposalBrief | null;
}

export type ActiveTab = 'corpus' | 'matrix' | 'gaps' | 'reviews';

export interface SourceSearchStatus {
  openalex: 'ok' | 'error' | 'skipped';
  arxiv: 'ok' | 'error' | 'skipped';
  crossref: 'ok' | 'error' | 'skipped';
  europepmc: 'ok' | 'error' | 'skipped';
}

export interface PaperSearchResponse {
  papers: Paper[];
  sourceStatus: SourceSearchStatus;
}

export interface ExpandedQueryAngle {
  label: string;
  query: string;
  rationale: string;
}

export interface ResolveLinksResponse {
  papers: Paper[];
  unresolved: Array<{ input: string; reason: string }>;
}
