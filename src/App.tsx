import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ChevronDown,
  Download,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type {
  ActiveTab,
  GapAnalysisResult,
  MatrixCellStatus,
  Paper,
  PaperClassification,
  ProposalBrief,
  ResearchReview,
} from './types.ts';
import { SAMPLE_REVIEWS } from './data/sampleReviews.ts';
import {
  createBlankReview,
  loadActiveReviewId,
  loadReviews,
  saveActiveReviewId,
  saveReviews,
} from './utils/storage.ts';
import {
  exportReviewAsBibTeX,
  exportReviewAsCsv,
  exportReviewAsJson,
  exportReviewAsMarkdown,
} from './utils/exporters.ts';
import { readJsonResponse } from './utils/api.ts';
import { TopBar } from './components/TopBar.tsx';
import { CorpusView } from './components/CorpusView.tsx';
import { MatrixView } from './components/MatrixView.tsx';
import { GapsView } from './components/GapsView.tsx';
import { SavedReviewsView } from './components/SavedReviewsView.tsx';
import { PaperDrawer } from './components/PaperDrawer.tsx';
import { ProposalModal } from './components/ProposalModal.tsx';
import { DemoOverlay } from './components/DemoOverlay.tsx';
import {
  DEMO_PROPOSAL_BRIEF,
  DEMO_SCENES,
  TOTAL_DEMO_SECONDS,
} from './data/demoStoryboard.ts';

export default function App() {
  const [reviews, setReviews] = useState<ResearchReview[]>(() => loadReviews());
  const [activeReviewId, setActiveReviewId] = useState<string>(() =>
    loadActiveReviewId(loadReviews())
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>('corpus');

  // Shared interactive states
  const [inspectedPaperId, setInspectedPaperId] = useState<string | null>(null);
  const [focusedMatrixCell, setFocusedMatrixCell] = useState<{
    method: string;
    domain: string;
  } | null>(null);
  const [pendingSearchQuery, setPendingSearchQuery] = useState<string | null>(null);

  // Analysis & Proposal Brief state
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisStage, setAnalysisStage] = useState<string>('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [isGeneratingBrief, setIsGeneratingBrief] = useState(false);
  const [isProposalModalOpen, setIsProposalModalOpen] = useState(false);

  // Export menu & toast
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Silent 2-minute Auto-Demo Mode state (?demo=1 or footer launcher)
  const [isDemoMode, setIsDemoMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('demo') === '1';
  });
  const [demoStarted, setDemoStarted] = useState(false);
  const [demoPlaying, setDemoPlaying] = useState(false);
  const [demoHideControls, setDemoHideControls] = useState(false);
  const [demoElapsedSec, setDemoElapsedSec] = useState(0);

  useEffect(() => {
    saveReviews(reviews);
  }, [reviews]);

  useEffect(() => {
    if (activeReviewId) {
      saveActiveReviewId(activeReviewId);
    }
  }, [activeReviewId]);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const showToast = (message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3400);
  };

  const activeReview = useMemo(() => {
    if (isDemoMode) {
      return {
        ...SAMPLE_REVIEWS[0],
        proposalBrief: DEMO_PROPOSAL_BRIEF,
      };
    }
    return reviews.find((r) => r.id === activeReviewId) || reviews[0];
  }, [reviews, activeReviewId, isDemoMode]);

  const demoSceneState = useMemo(() => {
    let acc = 0;
    for (let i = 0; i < DEMO_SCENES.length; i++) {
      const end = acc + DEMO_SCENES[i].durationSec;
      if (demoElapsedSec < end || i === DEMO_SCENES.length - 1) {
        return { index: i, scene: DEMO_SCENES[i] };
      }
      acc = end;
    }
    return { index: 0, scene: DEMO_SCENES[0] };
  }, [demoElapsedSec]);

  const currentDemoScene = isDemoMode && demoStarted ? demoSceneState.scene : null;

  // Advance silent demo clock smoothly
  useEffect(() => {
    if (!isDemoMode || !demoStarted || !demoPlaying) return;
    const id = window.setInterval(() => {
      setDemoElapsedSec((prev) => {
        if (prev + 0.25 >= TOTAL_DEMO_SECONDS) {
          setDemoPlaying(false);
          return TOTAL_DEMO_SECONDS;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => window.clearInterval(id);
  }, [isDemoMode, demoStarted, demoPlaying]);

  // Apply active demo scene transitions to views, drawers, modals, and scroll
  useEffect(() => {
    if (!currentDemoScene) return;
    setActiveTab(currentDemoScene.tab);
    setFocusedMatrixCell(currentDemoScene.focusMatrixCell ?? null);
    setInspectedPaperId(currentDemoScene.inspectPaperId ?? null);
    setIsProposalModalOpen(Boolean(currentDemoScene.openProposalModal));
    if (typeof currentDemoScene.scrollY === 'number') {
      window.scrollTo({ top: currentDemoScene.scrollY, behavior: 'smooth' });
    }
  }, [currentDemoScene]);

  const jumpToDemoScene = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(DEMO_SCENES.length - 1, targetIdx));
    let startSec = 0;
    for (let i = 0; i < clamped; i++) {
      startSec += DEMO_SCENES[i].durationSec;
    }
    setDemoElapsedSec(startSec);
  };

  const enterDemoMode = () => {
    setIsDemoMode(true);
    setDemoStarted(false);
    setDemoPlaying(false);
    setDemoHideControls(false);
    setDemoElapsedSec(0);
    setInspectedPaperId(null);
    setIsProposalModalOpen(false);
    setActiveTab('corpus');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitDemoMode = () => {
    setIsDemoMode(false);
    setDemoStarted(false);
    setDemoPlaying(false);
    setDemoHideControls(false);
    setDemoElapsedSec(0);
    setInspectedPaperId(null);
    setIsProposalModalOpen(false);
    setFocusedMatrixCell(null);
    if (typeof window !== 'undefined' && window.location.search.includes('demo=1')) {
      const url = new URL(window.location.href);
      url.searchParams.delete('demo');
      window.history.replaceState({}, '', url.pathname + url.search);
    }
  };

  const mutateActiveReview = (updater: (rev: ResearchReview) => ResearchReview) => {
    setReviews((prev) =>
      prev.map((rev) =>
        rev.id === activeReview.id
          ? { ...updater(rev), updatedAt: new Date().toISOString() }
          : rev
      )
    );
  };

  const isAnalysisStale = useMemo(() => {
    if (!activeReview?.analysis) return false;
    const analyzedIds = new Set(activeReview.analysis.corpusPaperIds);
    if (analyzedIds.size !== activeReview.papers.length) return true;
    return activeReview.papers.some((p) => !analyzedIds.has(p.id));
  }, [activeReview]);

  const inspectedPaperEntry = useMemo(() => {
    if (!inspectedPaperId || !activeReview) return null;
    const idx = activeReview.papers.findIndex((p) => p.id === inspectedPaperId);
    if (idx === -1) return null;
    return { paper: activeReview.papers[idx], refIndex: idx + 1 };
  }, [inspectedPaperId, activeReview]);

  const handleAddPapers = (incoming: Paper[]): number => {
    let addedCount = 0;
    mutateActiveReview((rev) => {
      const existingIds = new Set(rev.papers.map((p) => p.id));
      const existingTitles = new Set(
        rev.papers.map((p) =>
          p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80)
        )
      );

      const toAdd: Paper[] = [];
      for (const candidate of incoming) {
        const titleKey = candidate.title
          .toLowerCase()
          .replace(/[^a-z0-9]/g, '')
          .slice(0, 80);
        if (existingIds.has(candidate.id) || existingTitles.has(titleKey)) {
          continue;
        }
        existingIds.add(candidate.id);
        existingTitles.add(titleKey);
        toAdd.push(candidate);
      }

      addedCount = toAdd.length;
      if (toAdd.length === 0) return rev;
      return { ...rev, papers: [...rev.papers, ...toAdd] };
    });
    return addedCount;
  };

  const handleRemovePaper = (paperId: string) => {
    mutateActiveReview((rev) => ({
      ...rev,
      papers: rev.papers.filter((p) => p.id !== paperId),
    }));
    showToast('Removed paper from review.');
  };

  const handleUpdatePaperNotes = (paperId: string, notes: string) => {
    mutateActiveReview((rev) => ({
      ...rev,
      papers: rev.papers.map((p) =>
        p.id === paperId ? { ...p, userNotes: notes } : p
      ),
    }));
  };

  // Live reclassification inside PaperDrawer updates both paper AND matrixCells counts immediately
  const handleUpdatePaperClassification = (
    paperId: string,
    methodCategory: string,
    domainCategory: string
  ) => {
    mutateActiveReview((rev) => {
      const updatedPapers = rev.papers.map((p) =>
        p.id === paperId && p.classification
          ? {
              ...p,
              classification: {
                ...p.classification,
                methodCategory,
                domainCategory,
              },
            }
          : p
      );

      if (!rev.analysis) {
        return { ...rev, papers: updatedPapers };
      }

      const rebuiltCells = rev.analysis.matrixCells.map((cell) => {
        const matchingIds = updatedPapers
          .filter(
            (p) =>
              p.classification?.methodCategory === cell.method &&
              p.classification?.domainCategory === cell.domain
          )
          .map((p) => p.id);

        let nextStatus: MatrixCellStatus = cell.status;
        if (matchingIds.length >= 2) nextStatus = 'covered';
        else if (matchingIds.length === 1) nextStatus = 'sparse';
        else if (cell.status !== 'not_applicable') nextStatus = 'gap_opportunity';

        return {
          ...cell,
          paperIds: matchingIds,
          status: nextStatus,
        };
      });

      return {
        ...rev,
        papers: updatedPapers,
        analysis: {
          ...rev.analysis,
          matrixCells: rebuiltCells,
        },
      };
    });
    showToast('Updated classification and recalculated coverage matrix.');
  };

  const handleAnalyzeCorpus = async () => {
    if (!activeReview || activeReview.papers.length < 2) {
      showToast('Add at least 2 papers before running gap analysis.');
      return;
    }

    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisStage(
      `Classifying ${activeReview.papers.length} papers into research methods & domains…`
    );

    const stageTimer = window.setTimeout(() => {
      setAnalysisStage(
        'Clustering recurring limitations, cross-paper tensions & ranked research gaps…'
      );
    }, 3500);

    try {
      const res = await fetch('/api/analyze/gaps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewTitle: activeReview.title,
          researchQuestion: activeReview.researchQuestion,
          papers: activeReview.papers,
        }),
      });

      const data = await readJsonResponse<{
        analysis?: GapAnalysisResult;
        classificationsById?: Record<string, PaperClassification>;
      }>(res);

      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Gap analysis failed.');
      }

      const classifications = data.classificationsById || {};
      const newAnalysis = data.analysis;

      mutateActiveReview((rev) => ({
        ...rev,
        papers: rev.papers.map((p) =>
          classifications[p.id]
            ? { ...p, classification: classifications[p.id] }
            : p
        ),
        analysis: newAnalysis,
      }));

      setFocusedMatrixCell(null);
      if (activeTab === 'corpus' || activeTab === 'reviews') {
        setActiveTab('matrix');
      }
      showToast(
        `Classified ${newAnalysis.corpusPaperIds.length} papers and surfaced ${newAnalysis.gaps.length} ranked research gaps.`
      );
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to complete gap analysis.'
      );
    } finally {
      window.clearTimeout(stageTimer);
      setIsAnalyzing(false);
      setAnalysisStage('');
    }
  };

  const handleGenerateProposalBrief = async () => {
    if (!activeReview?.analysis || activeReview.analysis.gaps.length === 0) {
      showToast('Run gap analysis first before drafting a proposal brief.');
      return;
    }

    const shortlisted = activeReview.analysis.gaps.filter((g) =>
      activeReview.shortlistedGapIds.includes(g.id)
    );
    const targetGaps =
      shortlisted.length > 0
        ? shortlisted
        : activeReview.analysis.gaps.slice(0, 2);

    setIsGeneratingBrief(true);
    setAnalysisError(null);

    try {
      const res = await fetch('/api/analyze/brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reviewTitle: activeReview.title,
          researchQuestion: activeReview.researchQuestion,
          gaps: targetGaps,
          papers: activeReview.papers,
          notesByGapId: activeReview.notesByGapId,
        }),
      });
      const data = await readJsonResponse<{ brief?: ProposalBrief }>(res);
      if (!res.ok || !data.brief) {
        throw new Error(data.error || 'Unable to generate proposal brief.');
      }
      mutateActiveReview((rev) => ({ ...rev, proposalBrief: data.brief }));
      setIsProposalModalOpen(true);
      showToast('Generated citation-grounded proposal brief.');
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to draft proposal brief.'
      );
    } finally {
      setIsGeneratingBrief(false);
    }
  };

  const handleToggleShortlist = (gapId: string) => {
    mutateActiveReview((rev) => {
      const exists = rev.shortlistedGapIds.includes(gapId);
      return {
        ...rev,
        shortlistedGapIds: exists
          ? rev.shortlistedGapIds.filter((id) => id !== gapId)
          : [...rev.shortlistedGapIds, gapId],
      };
    });
  };

  const handleUpdateGapNote = (gapId: string, note: string) => {
    mutateActiveReview((rev) => ({
      ...rev,
      notesByGapId: {
        ...rev.notesByGapId,
        [gapId]: note,
      },
    }));
  };

  const handleCreateReview = (title: string, question: string) => {
    const fresh = createBlankReview(title, question);
    setReviews((prev) => [fresh, ...prev]);
    setActiveReviewId(fresh.id);
    setActiveTab('corpus');
    setFocusedMatrixCell(null);
    setAnalysisError(null);
    showToast(`Created new review "${fresh.title}".`);
  };

  const handleImportReview = (imported: ResearchReview) => {
    setReviews((prev) => [imported, ...prev]);
    setActiveReviewId(imported.id);
    setFocusedMatrixCell(null);
    setAnalysisError(null);
    setActiveTab(imported.analysis ? 'matrix' : 'corpus');
    showToast(`Imported workspace "${imported.title}".`);
  };

  const handleDuplicateReview = (id: string) => {
    const source = reviews.find((r) => r.id === id);
    if (!source) return;
    const now = new Date().toISOString();
    const copy: ResearchReview = {
      ...source,
      id: `review-${Date.now().toString(36)}`,
      title: `${source.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    setReviews((prev) => [copy, ...prev]);
    setActiveReviewId(copy.id);
    showToast(`Duplicated "${source.title}".`);
  };

  const handleDeleteReview = (id: string) => {
    setReviews((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (id === activeReviewId && next[0]) {
        setActiveReviewId(next[0].id);
      }
      return next;
    });
    showToast('Deleted saved review.');
  };

  const handleLoadSampleReview = (sampleId: string) => {
    const sample =
      SAMPLE_REVIEWS.find((s) => s.id === sampleId) || SAMPLE_REVIEWS[0];
    const alreadyExists = reviews.some((r) => r.id === sample.id);
    if (alreadyExists) {
      setActiveReviewId(sample.id);
      setFocusedMatrixCell(null);
      setActiveTab('matrix');
      showToast(`Opened sample review "${sample.title}".`);
      return;
    }
    setReviews((prev) => [sample, ...prev]);
    setActiveReviewId(sample.id);
    setFocusedMatrixCell(null);
    setActiveTab('matrix');
    showToast(`Loaded sample review "${sample.title}".`);
  };

  return (
    <div className="min-h-screen bg-paper text-ink flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        paperCount={activeReview.papers.length}
        gapCount={activeReview.analysis?.gaps.length ?? 0}
        reviewCount={reviews.length}
        isAnalyzing={isAnalyzing}
        onAnalyze={() => void handleAnalyzeCorpus()}
      />

      {/* Contextual Workspace Title & Export Sub-Header */}
      {activeTab !== 'reviews' && (
        <div className="border-b border-hairline bg-surface">
          <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
            <div className="min-w-0 flex-1 space-y-1">
              <input
                type="text"
                aria-label="Review title"
                value={activeReview.title}
                onChange={(e) =>
                  mutateActiveReview((rev) => ({ ...rev, title: e.target.value }))
                }
                placeholder="Untitled Literature Review"
                className="w-full font-serif text-2xl sm:text-3xl font-semibold text-ink bg-transparent border-none p-0 focus:outline-none focus:ring-0 truncate"
              />
              <input
                type="text"
                aria-label="Guiding research question"
                value={activeReview.researchQuestion}
                onChange={(e) =>
                  mutateActiveReview((rev) => ({
                    ...rev,
                    researchQuestion: e.target.value,
                  }))
                }
                placeholder="Add a guiding question to steer pattern classification and gap detection…"
                className="w-full text-sm text-ink-muted bg-transparent border-none p-0 placeholder:text-ink-subtle focus:outline-none focus:ring-0"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => handleCreateReview('New Literature Review', '')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-paper border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>New Review</span>
              </button>

              <div className="relative" ref={exportMenuRef}>
                <button
                  type="button"
                  onClick={() => setExportMenuOpen((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-paper border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Export</span>
                  <ChevronDown
                    className="w-3.5 h-3.5 text-ink-subtle"
                    aria-hidden="true"
                  />
                </button>

                {exportMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-1.5 w-60 bg-surface border border-hairline rounded-md shadow-sm py-1 z-20"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        exportReviewAsMarkdown(activeReview);
                        setExportMenuOpen(false);
                        showToast('Exported Markdown gap brief (.md).');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-ink hover:bg-paper transition-colors"
                    >
                      Markdown Gap Brief (.md)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        exportReviewAsCsv(activeReview);
                        setExportMenuOpen(false);
                        showToast('Exported corpus spreadsheet (.csv).');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-ink hover:bg-paper transition-colors"
                    >
                      Corpus & Matrix CSV (.csv)
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        exportReviewAsBibTeX(activeReview);
                        setExportMenuOpen(false);
                        showToast('Exported BibTeX references (.bib).');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-ink hover:bg-paper transition-colors"
                    >
                      BibTeX Bibliography (.bib)
                    </button>
                    <div className="my-1 border-t border-hairline" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        exportReviewAsJson(activeReview);
                        setExportMenuOpen(false);
                        showToast('Exported workspace backup (.lacuna.json).');
                      }}
                      className="w-full text-left px-4 py-2 text-xs text-ink hover:bg-paper transition-colors"
                    >
                      Workspace Backup (.lacuna.json)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1380px] w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {isAnalyzing && (
          <div
            role="status"
            className="bg-surface border border-forest/30 rounded-lg px-5 py-4 flex items-center gap-3 text-sm text-ink"
          >
            <Loader2
              className="w-4 h-4 text-forest animate-spin shrink-0"
              aria-hidden="true"
            />
            <span>{analysisStage || 'Analyzing papers…'}</span>
          </div>
        )}

        {analysisError && !isAnalyzing && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-lg px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-sm text-red-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>{analysisError}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleAnalyzeCorpus()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-900 bg-white border border-red-300 hover:bg-red-100 rounded-md self-start whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Retry Analysis</span>
            </button>
          </div>
        )}

        {isAnalysisStale && !isAnalyzing && activeTab !== 'reviews' && (
          <div className="bg-ochre-wash/50 border border-ochre/25 rounded-lg px-5 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-ink">
            <span>
              Your corpus changed since the last classification run. Re-run analysis so the coverage matrix and ranked gaps reflect all{' '}
              <span className="font-mono tabular-nums font-medium">
                {activeReview.papers.length}
              </span>{' '}
              papers.
            </span>
            <button
              type="button"
              onClick={() => void handleAnalyzeCorpus()}
              className="font-medium text-forest hover:underline whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              Re-analyze Corpus
            </button>
          </div>
        )}

        {activeTab === 'corpus' && (
          <CorpusView
            papers={activeReview.papers}
            pendingSearchQuery={pendingSearchQuery}
            onClearPendingSearch={() => setPendingSearchQuery(null)}
            onAddPapers={handleAddPapers}
            onRemovePaper={handleRemovePaper}
            onInspectPaper={(id) => setInspectedPaperId(id)}
            onNotify={showToast}
            demoScene={currentDemoScene}
          />
        )}

        {activeTab === 'matrix' && (
          <MatrixView
            papers={activeReview.papers}
            analysis={activeReview.analysis}
            focusedCell={focusedMatrixCell}
            onSelectCell={setFocusedMatrixCell}
            onInspectPaper={(id) => setInspectedPaperId(id)}
            onAddPapers={handleAddPapers}
            onVerifyCellInSearch={(query) => {
              setPendingSearchQuery(query);
              setActiveTab('corpus');
            }}
            onJumpToGaps={() => setActiveTab('gaps')}
            onAnalyze={() => void handleAnalyzeCorpus()}
            isAnalyzing={isAnalyzing}
            onNotify={showToast}
            demoScene={currentDemoScene}
          />
        )}

        {activeTab === 'gaps' && (
          <GapsView
            papers={activeReview.papers}
            analysis={activeReview.analysis}
            shortlistedGapIds={activeReview.shortlistedGapIds}
            notesByGapId={activeReview.notesByGapId}
            proposalBrief={activeReview.proposalBrief ?? null}
            isGeneratingBrief={isGeneratingBrief}
            onToggleShortlist={handleToggleShortlist}
            onUpdateGapNote={handleUpdateGapNote}
            onInspectPaper={(id) => setInspectedPaperId(id)}
            onInspectMatrixCell={(method, domain) => {
              setFocusedMatrixCell({ method, domain });
              setActiveTab('matrix');
            }}
            onGenerateBrief={() => void handleGenerateProposalBrief()}
            onOpenBrief={() => setIsProposalModalOpen(true)}
            onAnalyze={() => void handleAnalyzeCorpus()}
            isAnalyzing={isAnalyzing}
            onNotify={showToast}
            demoScene={currentDemoScene}
          />
        )}

        {activeTab === 'reviews' && (
          <SavedReviewsView
            reviews={reviews}
            activeReviewId={activeReview.id}
            onSelectReview={(id) => {
              setActiveReviewId(id);
              setFocusedMatrixCell(null);
              setAnalysisError(null);
              setActiveTab('corpus');
            }}
            onCreateReview={handleCreateReview}
            onImportReview={handleImportReview}
            onDuplicateReview={handleDuplicateReview}
            onDeleteReview={handleDeleteReview}
            onLoadSampleReview={handleLoadSampleReview}
            onNotify={showToast}
          />
        )}
      </main>

      <footer className="border-t border-hairline mt-12">
        <div className="max-w-[1380px] mx-auto px-5 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-ink-subtle">
          <span>
            Lacuna · Open academic search via OpenAlex, arXiv, Crossref, and Europe PMC · Saved locally in your browser
          </span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={enterDemoMode}
              className="text-ink-muted hover:text-forest hover:underline transition-colors"
            >
              Silent 2-Min Demo
            </button>
            <span aria-hidden="true">·</span>
            <span>Free-tier literature pattern classification</span>
          </div>
        </div>
      </footer>

      <PaperDrawer
        paper={inspectedPaperEntry?.paper ?? null}
        referenceIndex={inspectedPaperEntry?.refIndex ?? null}
        availableMethods={activeReview.analysis?.methods ?? []}
        availableDomains={activeReview.analysis?.domains ?? []}
        onClose={() => setInspectedPaperId(null)}
        onUpdateNotes={handleUpdatePaperNotes}
        onUpdateClassification={handleUpdatePaperClassification}
        onRemovePaper={handleRemovePaper}
      />

      {isProposalModalOpen && (
        <ProposalModal
          brief={activeReview.proposalBrief ?? null}
          papers={activeReview.papers}
          isGenerating={isGeneratingBrief}
          onClose={() => setIsProposalModalOpen(false)}
          onRegenerate={() => void handleGenerateProposalBrief()}
          onInspectPaper={(id) => setInspectedPaperId(id)}
          onNotify={showToast}
        />
      )}

      {isDemoMode && (
        <DemoOverlay
          started={demoStarted}
          isPlaying={demoPlaying}
          hideControls={demoHideControls}
          sceneIndex={demoSceneState.index}
          totalScenes={DEMO_SCENES.length}
          scene={demoSceneState.scene}
          elapsedSec={demoElapsedSec}
          totalSec={TOTAL_DEMO_SECONDS}
          onStart={() => {
            setDemoElapsedSec(0);
            setDemoStarted(true);
            setDemoPlaying(true);
          }}
          onTogglePlay={() => {
            if (demoElapsedSec >= TOTAL_DEMO_SECONDS) {
              setDemoElapsedSec(0);
              setDemoPlaying(true);
            } else {
              setDemoPlaying((prev) => !prev);
            }
          }}
          onPrevScene={() => jumpToDemoScene(demoSceneState.index - 1)}
          onNextScene={() => jumpToDemoScene(demoSceneState.index + 1)}
          onRestart={() => {
            setDemoElapsedSec(0);
            setDemoPlaying(true);
          }}
          onToggleHideControls={() => setDemoHideControls((prev) => !prev)}
          onExit={exitDemoMode}
        />
      )}

      {toast && !isDemoMode && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-ink text-white text-xs font-medium px-4 py-2.5 rounded-md shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
