import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Compass,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  GapAnalysisResult,
  MatrixCell,
  Paper,
  PaperSearchResponse,
} from '../types.ts';
import { readJsonResponse } from '../utils/api.ts';
import { DEMO_SEARCH_HITS, type DemoScene } from '../data/demoStoryboard.ts';

type MatrixFilter = 'all' | 'gaps' | 'populated';

interface MatrixViewProps {
  papers: Paper[];
  analysis: GapAnalysisResult | null;
  focusedCell: { method: string; domain: string } | null;
  onSelectCell: (cell: { method: string; domain: string } | null) => void;
  onInspectPaper: (paperId: string) => void;
  onAddPapers: (papers: Paper[]) => number;
  onVerifyCellInSearch: (query: string) => void;
  onJumpToGaps: () => void;
  onAnalyze: () => void;
  isAnalyzing: boolean;
  onNotify: (message: string) => void;
  demoScene?: DemoScene | null;
}

export function MatrixView({
  papers,
  analysis,
  focusedCell,
  onSelectCell,
  onInspectPaper,
  onAddPapers,
  onVerifyCellInSearch,
  onJumpToGaps,
  onAnalyze,
  isAnalyzing,
  onNotify,
  demoScene,
}: MatrixViewProps) {
  const [filter, setFilter] = useState<MatrixFilter>('all');

  // Inline live external verification state for the currently selected cell
  const [verifyingCellKey, setVerifyingCellKey] = useState<string | null>(null);
  const [verificationHits, setVerificationHits] = useState<Paper[] | null>(null);
  const [verificationError, setVerificationError] = useState<string | null>(null);

  const paperById = useMemo(() => {
    const map = new Map<string, { paper: Paper; refIndex: number }>();
    papers.forEach((paper, idx) => {
      map.set(paper.id, { paper, refIndex: idx + 1 });
    });
    return map;
  }, [papers]);

  const existingTitleKeys = useMemo(() => {
    return new Set(
      papers.map((p) =>
        p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80)
      )
    );
  }, [papers]);

  const cellMap = useMemo(() => {
    const map = new Map<string, MatrixCell>();
    if (!analysis) return map;
    for (const cell of analysis.matrixCells) {
      map.set(`${cell.method}|||${cell.domain}`, cell);
    }
    return map;
  }, [analysis]);

  const maxCount = useMemo(() => {
    if (!analysis) return 1;
    let m = 1;
    for (const c of analysis.matrixCells) {
      if (c.paperIds.length > m) m = c.paperIds.length;
    }
    return m;
  }, [analysis]);

  const yearHistogram = useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of papers) {
      if (p.year && p.year >= 1980 && p.year <= 2030) {
        counts.set(p.year, (counts.get(p.year) ?? 0) + 1);
      }
    }
    const sorted = Array.from(counts.entries())
      .sort((a, b) => a[0] - b[0])
      .slice(-6);
    const maxVal = sorted.reduce((acc, [, v]) => Math.max(acc, v), 1);
    return { entries: sorted, maxVal };
  }, [papers]);

  const activeCell: MatrixCell | null = useMemo(() => {
    if (!analysis) return null;
    if (focusedCell) {
      const found = cellMap.get(`${focusedCell.method}|||${focusedCell.domain}`);
      if (found) return found;
    }
    return (
      analysis.matrixCells.find((c) => c.status === 'gap_opportunity') ||
      analysis.matrixCells[0] ||
      null
    );
  }, [analysis, focusedCell, cellMap]);

  const activeCellKey = activeCell
    ? `${activeCell.method}|||${activeCell.domain}`
    : null;

  // Reset inline verification results when switching selected cell
  useEffect(() => {
    if (demoScene?.showInlineVerification) {
      setVerificationHits(DEMO_SEARCH_HITS.slice(0, 2));
      setVerificationError(null);
      return;
    }
    setVerificationHits(null);
    setVerificationError(null);
  }, [activeCellKey, demoScene]);

  const handleInlineVerifyCell = async (cell: MatrixCell) => {
    const key = `${cell.method}|||${cell.domain}`;
    setVerifyingCellKey(key);
    setVerificationError(null);
    setVerificationHits(null);

    try {
      const q = `${cell.method} ${cell.domain}`;
      const params = new URLSearchParams({
        q,
        sources: 'openalex,arxiv,crossref',
        limit: '5',
      });
      const res = await fetch(`/api/papers/search?${params.toString()}`);
      const data = await readJsonResponse<PaperSearchResponse>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Live verification failed.');
      }
      setVerificationHits((data.papers || []).slice(0, 4));
    } catch (err) {
      setVerificationError(
        err instanceof Error ? err.message : 'Unable to query live databases.'
      );
    } finally {
      setVerifyingCellKey(null);
    }
  };

  if (!analysis) {
    return (
      <section className="bg-surface border border-hairline rounded-lg px-8 py-16 text-center max-w-2xl mx-auto">
        <Compass className="w-7 h-7 text-ink-muted mx-auto mb-3" aria-hidden="true" />
        <h2 className="font-serif text-2xl font-semibold text-ink">
          No Coverage Matrix Generated Yet
        </h2>
        <p className="text-sm text-ink-muted mt-2 leading-relaxed">
          {papers.length < 2
            ? 'Add at least 2 papers in the Corpus tab first. Lacuna will classify every paper by research method and application domain to map dense clusters against unexplored gaps.'
            : `You have ${papers.length} papers ready in your corpus. Run gap analysis to classify methods and domains onto an interactive coverage heatmap.`}
        </p>
        {papers.length >= 2 && (
          <button
            type="button"
            disabled={isAnalyzing}
            onClick={onAnalyze}
            className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md transition-colors"
          >
            <Sparkles className="w-4 h-4" aria-hidden="true" />
            <span>{isAnalyzing ? 'Analyzing Corpus…' : 'Generate Coverage Matrix'}</span>
          </button>
        )}
      </section>
    );
  }

  const gapOpportunityCount = analysis.matrixCells.filter(
    (c) => c.status === 'gap_opportunity'
  ).length;
  const coveredCellCount = analysis.matrixCells.filter(
    (c) => c.paperIds.length > 0
  ).length;

  const getCellVisualClasses = (cell: MatrixCell, isSelected: boolean): string => {
    const dim =
      (filter === 'gaps' && cell.status !== 'gap_opportunity') ||
      (filter === 'populated' && cell.paperIds.length === 0);

    const ring = isSelected ? 'ring-2 ring-inset ring-forest' : '';
    const opacityClass = dim ? 'opacity-25' : 'opacity-100';

    if (cell.status === 'not_applicable') {
      return `bg-stone-tint/50 text-ink-subtle ${ring} ${opacityClass}`;
    }

    if (cell.status === 'gap_opportunity' && cell.paperIds.length === 0) {
      return `bg-ochre-wash/65 hover:bg-ochre-wash text-ochre ${ring} ${opacityClass}`;
    }

    const ratio = cell.paperIds.length / Math.max(maxCount, 1);
    if (cell.paperIds.length === 0) {
      return `bg-paper hover:bg-stone-tint/60 text-ink-subtle ${ring} ${opacityClass}`;
    }
    if (ratio >= 0.75 && cell.paperIds.length >= 3) {
      return `bg-lapis/30 hover:bg-lapis/35 text-ink ${ring} ${opacityClass}`;
    }
    if (ratio >= 0.45 && cell.paperIds.length >= 2) {
      return `bg-lapis/18 hover:bg-lapis/25 text-ink ${ring} ${opacityClass}`;
    }
    return `bg-lapis/8 hover:bg-lapis/14 text-ink ${ring} ${opacityClass}`;
  };

  const activeCellPapers = activeCell
    ? activeCell.paperIds
        .map((id) => paperById.get(id))
        .filter((entry): entry is { paper: Paper; refIndex: number } => Boolean(entry))
    : [];

  const relatedGaps = activeCell
    ? analysis.gaps.filter(
        (g) =>
          g.targetMethod === activeCell.method && g.targetDomain === activeCell.domain
      )
    : [];

  return (
    <div className="space-y-8">
      {/* Editorial overview strip */}
      <section className="border-b border-hairline pb-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
          <div className="max-w-3xl">
            <h2 className="font-serif text-2xl font-semibold text-ink">
              Method × Domain Coverage Matrix
            </h2>
            <p className="mt-1.5 text-sm text-ink-muted leading-relaxed">
              {analysis.synthesisSummary}
            </p>
          </div>

          <div
            role="group"
            aria-label="Highlight matrix cells"
            className="inline-flex items-center p-1 bg-stone-tint rounded-md self-start shrink-0"
          >
            {(
              [
                { id: 'all', label: 'All Cells' },
                { id: 'gaps', label: 'Gap Opportunities' },
                { id: 'populated', label: 'Populated Only' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                  filter === opt.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Clean hairline stat strip + Corpus Publication Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-3 border-t border-hairline items-end">
          <dl className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div>
              <dt className="text-xs text-ink-subtle">Classified Papers</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                {analysis.corpusPaperIds.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-subtle">Method Axes</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                {analysis.methods.length}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-subtle">Covered Intersections</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ink tabular-nums">
                {coveredCellCount}{' '}
                <span className="text-xs font-normal text-ink-subtle">
                  / {analysis.matrixCells.length}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-ink-subtle">Flagged Gap Cells</dt>
              <dd className="mt-1 font-mono text-lg font-semibold text-ochre tabular-nums">
                {gapOpportunityCount}
              </dd>
            </div>
          </dl>

          {yearHistogram.entries.length > 0 && (
            <div className="lg:col-span-4 lg:border-l lg:border-hairline lg:pl-6">
              <div className="text-xs text-ink-subtle mb-2">
                Corpus Publication Distribution
              </div>
              <div className="flex items-end gap-2 h-11">
                {yearHistogram.entries.map(([yr, count]) => {
                  const pct = Math.max(18, Math.round((count / yearHistogram.maxVal) * 100));
                  return (
                    <div
                      key={yr}
                      className="flex-1 flex flex-col items-center gap-1 min-w-0"
                      title={`${yr}: ${count} paper${count === 1 ? '' : 's'}`}
                    >
                      <div className="w-full flex items-end justify-center h-6">
                        <div
                          className="w-full max-w-[26px] bg-lapis/35 rounded-t-[2px]"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="font-mono text-[10px] text-ink-subtle tabular-nums">
                        {yr}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Matrix + Right Cell Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
        <div className="xl:col-span-8 bg-surface border border-hairline rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-hairline bg-stone-tint/60">
                  <th className="py-3.5 px-4 text-xs font-semibold text-ink-muted min-w-[180px] border-r border-hairline">
                    Method \ Domain
                  </th>
                  {analysis.domains.map((domain) => (
                    <th
                      key={domain}
                      className="py-3.5 px-3 text-xs font-semibold text-ink text-center min-w-[125px] border-r last:border-r-0 border-hairline"
                    >
                      {domain}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                {analysis.methods.map((method) => (
                  <tr key={method}>
                    <th
                      scope="row"
                      className="py-4 px-4 text-xs font-semibold text-ink bg-paper/60 border-r border-hairline align-middle"
                    >
                      {method}
                    </th>
                    {analysis.domains.map((domain) => {
                      const cell = cellMap.get(`${method}|||${domain}`);
                      if (!cell) return <td key={domain} />;
                      const isSelected =
                        activeCell?.method === method &&
                        activeCell?.domain === domain;
                      const count = cell.paperIds.length;
                      return (
                        <td
                          key={domain}
                          className="p-0 border-r last:border-r-0 border-hairline"
                        >
                          <button
                            type="button"
                            onClick={() => onSelectCell({ method, domain })}
                            className={`w-full h-20 px-2.5 py-2 flex flex-col items-center justify-center gap-1 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-forest ${getCellVisualClasses(
                              cell,
                              isSelected
                            )}`}
                          >
                            {cell.status === 'not_applicable' ? (
                              <span className="font-mono text-xs text-ink-subtle">
                                —
                              </span>
                            ) : (
                              <>
                                <span className="font-mono text-base font-semibold tabular-nums leading-none">
                                  {count}
                                </span>
                                <span className="text-[11px] leading-none">
                                  {cell.status === 'gap_opportunity' && count === 0
                                    ? 'Open gap'
                                    : count === 1
                                      ? '1 paper'
                                      : `${count} papers`}
                                </span>
                              </>
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Quiet Legend */}
          <div className="px-4 py-3 border-t border-hairline bg-paper/60 flex flex-wrap items-center justify-between gap-4 text-xs text-ink-muted">
            <div className="flex flex-wrap items-center gap-5">
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-xs bg-ochre-wash border border-ochre/30 inline-block" />
                <span>Open gap (0 papers)</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-xs bg-lapis/10 border border-lapis/20 inline-block" />
                <span>Sparse (1 paper)</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="w-3.5 h-3.5 rounded-xs bg-lapis/30 border border-lapis/30 inline-block" />
                <span>Higher coverage (2+ papers)</span>
              </span>
              <span className="inline-flex items-center gap-2">
                <span className="font-mono text-ink-subtle">—</span>
                <span>Not applicable</span>
              </span>
            </div>
            <span className="text-ink-subtle">Select any cell to inspect or live-verify</span>
          </div>
        </div>

        {/* Right Intersection Inspector with Inline Live Gap Verification */}
        <aside className="xl:col-span-4 bg-surface border border-hairline rounded-lg p-6 space-y-5">
          {activeCell ? (
            <>
              <div className="border-b border-hairline pb-4">
                <div className="text-xs text-ink-subtle">
                  {activeCell.status === 'gap_opportunity'
                    ? 'Flagged Research Gap Intersection'
                    : activeCell.status === 'not_applicable'
                      ? 'Low-Fit Intersection'
                      : activeCell.paperIds.length === 1
                        ? 'Thin Coverage Intersection'
                        : 'Covered Intersection'}
                </div>
                <h3 className="mt-1 font-serif text-lg font-semibold text-ink leading-snug">
                  {activeCell.method} × {activeCell.domain}
                </h3>
                <p className="mt-2 text-sm text-ink-muted leading-relaxed">
                  {activeCell.cellNote}
                </p>
              </div>

              {activeCellPapers.length > 0 ? (
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-ink-muted">
                    Papers at This Intersection ({activeCellPapers.length})
                  </div>
                  <div className="divide-y divide-hairline border-y border-hairline">
                    {activeCellPapers.map(({ paper, refIndex }) => (
                      <button
                        key={paper.id}
                        type="button"
                        onClick={() => onInspectPaper(paper.id)}
                        className="w-full py-3 text-left group"
                      >
                        <div className="text-xs text-ink-subtle font-mono tabular-nums">
                          [{refIndex}] · {paper.year ?? 'n.d.'} · {paper.authors[0]}
                        </div>
                        <div className="mt-0.5 text-sm font-medium text-ink group-hover:text-forest transition-colors leading-snug">
                          {paper.title}
                        </div>
                        {paper.classification?.keyFinding && (
                          <p className="mt-1 text-xs text-ink-muted line-clamp-2">
                            {paper.classification.keyFinding}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink-muted leading-relaxed">
                  No papers in your current corpus populate this cell. Run a live check across OpenAlex, arXiv, and Crossref below to verify whether external literature covers this combination.
                </p>
              )}

              {relatedGaps.length > 0 && (
                <div className="pt-2 border-t border-hairline space-y-2">
                  <div className="text-xs font-semibold text-ochre">
                    Linked Research Gap Proposal
                  </div>
                  {relatedGaps.map((gap) => (
                    <button
                      key={gap.id}
                      type="button"
                      onClick={onJumpToGaps}
                      className="w-full text-left py-2 group flex items-start justify-between gap-2"
                    >
                      <span className="text-sm font-medium text-ink group-hover:text-forest transition-colors leading-snug">
                        {String(gap.rank).padStart(2, '0')}. {gap.title}
                      </span>
                      <ArrowRight
                        className="w-4 h-4 text-ink-subtle group-hover:text-forest shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Inline Live External Literature Verification */}
              <div className="pt-3 border-t border-hairline space-y-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={verifyingCellKey === activeCellKey}
                    onClick={() => void handleInlineVerifyCell(activeCell)}
                    className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md transition-colors whitespace-nowrap"
                  >
                    {verifyingCellKey === activeCellKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Search className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {verifyingCellKey === activeCellKey
                        ? 'Checking Databases…'
                        : 'Verify Cell Live'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onVerifyCellInSearch(`${activeCell.method} ${activeCell.domain}`)
                    }
                    className="px-3 py-2 text-xs font-medium text-ink-muted hover:text-ink bg-paper border border-hairline rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    Full Search
                  </button>
                </div>

                {verificationError && (
                  <p className="text-xs text-red-700">{verificationError}</p>
                )}

                {verificationHits !== null && (
                  <div className="space-y-2.5 pt-1">
                    <div className="text-xs font-semibold text-ink">
                      {verificationHits.length === 0
                        ? 'Live Check: 0 external hits — gap appears robust'
                        : `Live Check: Top ${verificationHits.length} external hits`}
                    </div>
                    {verificationHits.length > 0 && (
                      <div className="divide-y divide-hairline border-y border-hairline">
                        {verificationHits.map((hit) => {
                          const titleKey = hit.title
                            .toLowerCase()
                            .replace(/[^a-z0-9]/g, '')
                            .slice(0, 80);
                          const alreadyAdded = existingTitleKeys.has(titleKey);
                          return (
                            <div key={hit.id} className="py-2.5 space-y-1">
                              <div className="flex items-start justify-between gap-2">
                                <span className="text-xs font-medium text-ink leading-snug">
                                  {hit.title}
                                </span>
                                <button
                                  type="button"
                                  disabled={alreadyAdded}
                                  onClick={() => {
                                    const added = onAddPapers([hit]);
                                    if (added > 0) {
                                      onNotify(
                                        'Added verified paper to corpus — re-run analysis to update the matrix.'
                                      );
                                    }
                                  }}
                                  className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium rounded whitespace-nowrap shrink-0 ${
                                    alreadyAdded
                                      ? 'text-ink-subtle bg-stone-tint cursor-default'
                                      : 'text-forest border border-forest/30 hover:bg-forest hover:text-white'
                                  }`}
                                >
                                  {alreadyAdded ? (
                                    <>
                                      <Check className="w-3 h-3" aria-hidden="true" />
                                      <span>Added</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3 h-3" aria-hidden="true" />
                                      <span>Add</span>
                                    </>
                                  )}
                                </button>
                              </div>
                              <div className="flex items-center gap-2 text-[11px] text-ink-subtle">
                                <span className="font-mono tabular-nums">
                                  {hit.year ?? 'n.d.'}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{hit.authors[0]}</span>
                                {hit.url && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <a
                                      href={hit.url}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-0.5 text-forest hover:underline shrink-0"
                                    >
                                      <span>Open</span>
                                      <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                                    </a>
                                  </>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          ) : (
            <p className="text-sm text-ink-muted">
              Select any cell in the matrix to inspect its papers and gap rationale.
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}
