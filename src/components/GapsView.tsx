import { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  FileText,
  Grid2x2,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type {
  GapAnalysisResult,
  GapType,
  Paper,
  ProposalBrief,
} from '../types.ts';
import type { DemoScene } from '../data/demoStoryboard.ts';

type GapSubView = 'gaps' | 'limitations' | 'tensions';

interface GapsViewProps {
  papers: Paper[];
  analysis: GapAnalysisResult | null;
  shortlistedGapIds: string[];
  notesByGapId: Record<string, string>;
  proposalBrief: ProposalBrief | null;
  isGeneratingBrief: boolean;
  onToggleShortlist: (gapId: string) => void;
  onUpdateGapNote: (gapId: string, note: string) => void;
  onInspectPaper: (paperId: string) => void;
  onInspectMatrixCell: (method: string, domain: string) => void;
  onGenerateBrief: () => void;
  onOpenBrief: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onNotify: (message: string) => void;
  demoScene?: DemoScene | null;
}

const GAP_TYPES: Array<'All' | GapType> = [
  'All',
  'Methodological Transfer',
  'Under-Evaluated Domain',
  'Unresolved Limitation',
  'Cross-Setting Generalization',
];

export function GapsView({
  papers,
  analysis,
  shortlistedGapIds,
  notesByGapId,
  proposalBrief,
  isGeneratingBrief,
  onToggleShortlist,
  onUpdateGapNote,
  onInspectPaper,
  onInspectMatrixCell,
  onGenerateBrief,
  onOpenBrief,
  onAnalyze,
  isAnalyzing,
  onNotify,
  demoScene,
}: GapsViewProps) {
  const [subView, setSubView] = useState<GapSubView>('gaps');
  const [selectedType, setSelectedType] = useState<'All' | GapType>('All');
  const [shortlistOnly, setShortlistOnly] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (demoScene?.gapsSubView) {
      setSubView(demoScene.gapsSubView);
    }
  }, [demoScene]);

  const paperIndexMap = useMemo(() => {
    const map = new Map<string, { paper: Paper; refIndex: number }>();
    papers.forEach((paper, idx) => {
      map.set(paper.id, { paper, refIndex: idx + 1 });
    });
    return map;
  }, [papers]);

  const filteredGaps = useMemo(() => {
    if (!analysis) return [];
    return analysis.gaps.filter((gap) => {
      if (shortlistOnly && !shortlistedGapIds.includes(gap.id)) return false;
      if (selectedType !== 'All' && gap.gapType !== selectedType) return false;
      return true;
    });
  }, [analysis, selectedType, shortlistOnly, shortlistedGapIds]);

  const handleCopyQuestion = async (gapId: string, question: string) => {
    try {
      await navigator.clipboard.writeText(question);
      setCopiedId(gapId);
      onNotify('Copied research question to clipboard.');
      setTimeout(() => setCopiedId((prev) => (prev === gapId ? null : prev)), 1800);
    } catch {
      onNotify('Clipboard access unavailable in this browser context.');
    }
  };

  if (!analysis) {
    return (
      <section className="bg-surface border border-hairline rounded-lg px-8 py-16 text-center max-w-2xl mx-auto">
        <Sparkles className="w-7 h-7 text-ink-muted mx-auto mb-3" aria-hidden="true" />
        <h2 className="font-serif text-2xl font-semibold text-ink">
          No Ranked Research Gaps Yet
        </h2>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          {papers.length < 2
            ? 'Collect at least 2 papers in the Corpus tab first. Lacuna will cross-reference their methods, domains, recurring limitations, and tensions to draft ranked research gap briefs.'
            : `Analyze your ${papers.length} collected papers to generate ranked research gap proposals, recurring limitation clusters, and cross-paper tensions.`}
        </p>
        {papers.length >= 2 && (
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onAnalyze}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{isAnalyzing ? 'Synthesizing Gaps…' : 'Synthesize Research Gaps'}</span>
          </button>
        )}
      </section>
    );
  }

  const limitations = analysis.recurringLimitations || [];
  const tensions = analysis.tensions || [];

  return (
    <div className="space-y-8">
      {/* Header, Sub-view Switcher & Proposal Draft Trigger */}
      <section className="border-b border-hairline pb-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Research Gaps & Field Patterns
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              Synthesized across your{' '}
              <span className="font-mono tabular-nums text-ink">
                {analysis.corpusPaperIds.length}
              </span>{' '}
              classified papers. Click any bracketed reference to inspect the source paper, or turn shortlisted gaps into a 1-page proposal draft.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {proposalBrief && (
              <button
                type="button"
                onClick={onOpenBrief}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-forest bg-surface border border-forest/35 hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>View Proposal Draft</span>
              </button>
            )}

            <button
              type="button"
              disabled={isGeneratingBrief}
              onClick={onGenerateBrief}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {isGeneratingBrief ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {isGeneratingBrief
                  ? 'Drafting Proposal…'
                  : shortlistedGapIds.length > 0
                    ? `Draft Proposal (${shortlistedGapIds.length} Shortlisted)`
                    : 'Draft Proposal Brief'}
              </span>
            </button>
          </div>
        </div>

        {/* Sub-view segmented tabs + Gap Filters */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pt-1">
          <div
            role="tablist"
            aria-label="Gap synthesis sections"
            className="inline-flex items-center p-1 bg-stone-tint rounded-md self-start"
          >
            {(
              [
                { id: 'gaps', label: 'Ranked Gaps', count: analysis.gaps.length },
                {
                  id: 'limitations',
                  label: 'Recurring Limitations',
                  count: limitations.length,
                },
                {
                  id: 'tensions',
                  label: 'Cross-Paper Tensions',
                  count: tensions.length,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={subView === tab.id}
                type="button"
                onClick={() => setSubView(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  subView === tab.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 font-mono text-[11px] text-ink-subtle tabular-nums">
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {subView === 'gaps' && (
            <button
              type="button"
              onClick={() => setShortlistOnly((prev) => !prev)}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-medium rounded-md border transition-colors self-start whitespace-nowrap shrink-0 ${
                shortlistOnly
                  ? 'bg-forest text-white border-forest'
                  : 'bg-surface text-ink border-hairline hover:bg-stone-tint'
              }`}
            >
              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Shortlisted Only ({shortlistedGapIds.length})</span>
            </button>
          )}
        </div>

        {subView === 'gaps' && (
          <div className="flex flex-wrap items-center gap-1.5">
            {GAP_TYPES.map((type) => {
              const active = selectedType === type;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={() => setSelectedType(type)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-ink text-white'
                      : 'bg-stone-tint/70 text-ink-muted hover:text-ink hover:bg-stone-tint'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Sub-view 1: Ranked Research Gap Proposals */}
      {subView === 'gaps' &&
        (filteredGaps.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-lg px-6 py-12 text-center text-sm text-ink-muted">
            No research gaps match the selected filter.
          </div>
        ) : (
          <div className="space-y-8">
            {filteredGaps.map((gap) => {
              const isShortlisted = shortlistedGapIds.includes(gap.id);
              const citedEntries = gap.citedPaperIds
                .map((id) => paperIndexMap.get(id))
                .filter(
                  (entry): entry is { paper: Paper; refIndex: number } =>
                    Boolean(entry)
                );

              return (
                <article
                  key={gap.id}
                  className="bg-surface border border-hairline rounded-lg overflow-hidden"
                >
                  <div className="px-6 py-5 border-b border-hairline flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-muted">
                        <span className="font-mono font-semibold text-ochre tabular-nums">
                          {String(gap.rank).padStart(2, '0')}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-ink">{gap.gapType}</span>
                        <span aria-hidden="true">·</span>
                        <span>{gap.evidenceBasis}</span>
                      </div>

                      <h3 className="font-serif text-xl font-semibold text-ink leading-snug max-w-3xl">
                        {gap.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onInspectMatrixCell(gap.targetMethod, gap.targetDomain)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-ink-muted hover:text-ink bg-paper border border-hairline rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Grid2x2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View on Matrix</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleShortlist(gap.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                          isShortlisted
                            ? 'bg-forest text-white border-forest'
                            : 'bg-surface text-ink border-hairline hover:bg-stone-tint'
                        }`}
                      >
                        <Bookmark
                          className={`w-3.5 h-3.5 ${isShortlisted ? 'fill-current' : ''}`}
                          aria-hidden="true"
                        />
                        <span>{isShortlisted ? 'Shortlisted' : 'Shortlist'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
                    <div className="lg:col-span-8 p-6 space-y-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div>
                          <h4 className="text-xs font-semibold text-ink-subtle mb-1.5">
                            What Existing Work Covers
                          </h4>
                          <p className="text-sm text-ink leading-relaxed">
                            {gap.existingCoverageSummary}
                          </p>
                        </div>
                        <div>
                          <h4 className="text-xs font-semibold text-ochre mb-1.5">
                            What Is Missing
                          </h4>
                          <p className="text-sm text-ink leading-relaxed">
                            {gap.missingPiece}
                          </p>
                        </div>
                      </div>

                      <div className="pt-4 border-t border-hairline">
                        <h4 className="text-xs font-semibold text-ink-subtle mb-1.5">
                          Why This Gap Matters
                        </h4>
                        <p className="text-sm text-ink leading-relaxed max-w-[70ch]">
                          {gap.rationale}
                        </p>
                      </div>

                      <div className="pt-4 border-t border-hairline">
                        <div className="flex items-center justify-between gap-3 mb-2">
                          <h4 className="text-xs font-semibold text-forest">
                            Suggested Research Question
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyQuestion(gap.id, gap.suggestedQuestion)
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-forest transition-colors"
                          >
                            {copiedId === gap.id ? (
                              <>
                                <Check
                                  className="w-3.5 h-3.5 text-forest"
                                  aria-hidden="true"
                                />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>
                        </div>
                        <p className="font-serif italic text-base text-ink leading-relaxed">
                          “{gap.suggestedQuestion}”
                        </p>
                      </div>
                    </div>

                    <div className="lg:col-span-4 p-6 bg-paper/50 space-y-5">
                      <div>
                        <div className="text-xs font-semibold text-ink-muted mb-2.5">
                          Supporting Citations ({citedEntries.length})
                        </div>
                        <div className="divide-y divide-hairline border-y border-hairline">
                          {citedEntries.map(({ paper, refIndex }) => (
                            <button
                              key={paper.id}
                              type="button"
                              onClick={() => onInspectPaper(paper.id)}
                              className="w-full py-2.5 text-left group"
                            >
                              <div className="text-xs text-ink-subtle font-mono tabular-nums">
                                [{refIndex}] · {paper.authors[0]} ({paper.year ?? 'n.d.'})
                              </div>
                              <div className="mt-0.5 text-xs font-medium text-ink group-hover:text-forest transition-colors leading-snug">
                                {paper.title}
                              </div>
                              {paper.classification?.limitations?.[0] && (
                                <p className="mt-1 text-[11px] text-ink-muted line-clamp-2">
                                  Limitation: {paper.classification.limitations[0]}
                                </p>
                              )}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor={`gap-note-${gap.id}`}
                          className="block text-xs font-semibold text-ink-muted mb-1.5"
                        >
                          Thesis / Proposal Notes
                        </label>
                        <textarea
                          id={`gap-note-${gap.id}`}
                          rows={3}
                          value={notesByGapId[gap.id] || ''}
                          onChange={(e) => onUpdateGapNote(gap.id, e.target.value)}
                          placeholder="Jot down datasets, advisor feedback, or feasibility notes…"
                          className="w-full rounded-md border border-hairline bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* Sub-view 2: Recurring Limitation Clusters */}
      {subView === 'limitations' &&
        (limitations.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-lg px-6 py-12 text-center text-sm text-ink-muted">
            Re-run <span className="font-medium text-ink">Analyze Gaps</span> to cluster recurring limitations across your corpus.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {limitations.map((lim, idx) => {
              const cited = lim.citedPaperIds
                .map((id) => paperIndexMap.get(id))
                .filter(
                  (entry): entry is { paper: Paper; refIndex: number } =>
                    Boolean(entry)
                );
              return (
                <article
                  key={lim.id}
                  className="bg-surface border border-hairline rounded-lg p-6 flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-2">
                    <div className="text-xs text-ink-muted flex items-center gap-2">
                      <span className="font-mono font-semibold text-ochre tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        Cited across {cited.length} paper{cited.length === 1 ? '' : 's'}
                      </span>
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-ink leading-snug">
                      {lim.theme}
                    </h3>
                    <p className="text-sm text-ink-muted leading-relaxed">
                      {lim.summary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-hairline space-y-2">
                    <div className="text-xs font-semibold text-ink-subtle">
                      Source Papers Flagging This Bottleneck
                    </div>
                    <div className="divide-y divide-hairline border-y border-hairline">
                      {cited.map(({ paper, refIndex }) => (
                        <button
                          key={paper.id}
                          type="button"
                          onClick={() => onInspectPaper(paper.id)}
                          className="w-full py-2 text-left group flex items-baseline gap-2"
                        >
                          <span className="font-mono text-xs text-forest tabular-nums shrink-0">
                            [{refIndex}]
                          </span>
                          <span className="text-xs text-ink group-hover:text-forest transition-colors line-clamp-1">
                            {paper.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* Sub-view 3: Cross-Paper Tensions & Trade-Offs */}
      {subView === 'tensions' &&
        (tensions.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-lg px-6 py-12 text-center text-sm text-ink-muted">
            Re-run <span className="font-medium text-ink">Analyze Gaps</span> to detect methodological trade-offs and tensions across papers.
          </div>
        ) : (
          <div className="space-y-6">
            {tensions.map((tension, idx) => {
              const cited = tension.citedPaperIds
                .map((id) => paperIndexMap.get(id))
                .filter(
                  (entry): entry is { paper: Paper; refIndex: number } =>
                    Boolean(entry)
                );
              return (
                <article
                  key={tension.id}
                  className="bg-surface border border-hairline rounded-lg overflow-hidden"
                >
                  <div className="px-6 py-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-ochre tabular-nums">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-serif text-lg font-semibold text-ink">
                        {tension.topic}
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="text-ink-subtle">Citations:</span>
                      {cited.map(({ paper, refIndex }) => (
                        <button
                          key={paper.id}
                          type="button"
                          onClick={() => onInspectPaper(paper.id)}
                          title={paper.title}
                          className="font-mono text-forest hover:underline tabular-nums"
                        >
                          [{refIndex}]
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-semibold text-ink-subtle mb-1.5">
                        Observed Strength / Finding A
                      </h4>
                      <p className="text-sm text-ink leading-relaxed">
                        {tension.sideA}
                      </p>
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-ochre mb-1.5">
                        Competing Trade-Off / Finding B
                      </h4>
                      <p className="text-sm text-ink leading-relaxed">
                        {tension.sideB}
                      </p>
                    </div>
                  </div>

                  <div className="px-6 py-4 border-t border-hairline bg-paper/60">
                    <span className="text-xs font-semibold text-forest mr-2">
                      Research Implication:
                    </span>
                    <span className="text-sm text-ink">{tension.implication}</span>
                  </div>
                </article>
              );
            })}
          </div>
        ))}
    </div>
  );
}
