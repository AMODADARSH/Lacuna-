import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Columns3,
  Compass,
  ExternalLink,
  FileUp,
  Link2,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  ExpandedQueryAngle,
  Paper,
  PaperSearchResponse,
  ResolveLinksResponse,
  SourceSearchStatus,
} from '../types.ts';
import { parseBibTeX } from '../utils/bibtex.ts';
import { readJsonResponse } from '../utils/api.ts';
import { CompareModal } from './CompareModal.tsx';
import {
  DEMO_EXPANDED_ANGLES,
  DEMO_SEARCH_HITS,
  DEMO_SEARCH_QUERY,
  type DemoScene,
} from '../data/demoStoryboard.ts';

type IngestionMode = 'search' | 'links' | 'pdf' | 'bibtex';

interface CorpusViewProps {
  papers: Paper[];
  pendingSearchQuery: string | null;
  onClearPendingSearch: () => void;
  onAddPapers: (newPapers: Paper[]) => number;
  onRemovePaper: (paperId: string) => void;
  onInspectPaper: (paperId: string) => void;
  onNotify: (message: string) => void;
  demoScene?: DemoScene | null;
}

const SOURCE_DISPLAY: Record<Paper['source'], string> = {
  openalex: 'OpenAlex',
  arxiv: 'arXiv',
  crossref: 'Crossref',
  europepmc: 'Europe PMC',
  pdf: 'PDF',
  bibtex: 'BibTeX',
  link: 'Link / DOI',
  manual: 'Manual',
};

const QUICK_TOPICS = [
  'federated learning healthcare privacy',
  'solid state battery degradation modeling',
  'retrieval augmented generation legal reasoning',
];

export function CorpusView({
  papers,
  pendingSearchQuery,
  onClearPendingSearch,
  onAddPapers,
  onRemovePaper,
  onInspectPaper,
  onNotify,
  demoScene,
}: CorpusViewProps) {
  const [mode, setMode] = useState<IngestionMode>('search');

  // Academic Search & Smart Query Expansion state
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [yearFrom, setYearFrom] = useState<string>('2021');
  const [sources, setSources] = useState<{
    openalex: boolean;
    arxiv: boolean;
    crossref: boolean;
    europepmc: boolean;
  }>({ openalex: true, arxiv: true, crossref: true, europepmc: true });
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchResults, setSearchResults] = useState<Paper[]>([]);
  const [sourceStatus, setSourceStatus] = useState<SourceSearchStatus | null>(null);
  const [selectedResultIds, setSelectedResultIds] = useState<Set<string>>(new Set());

  const [isExpanding, setIsExpanding] = useState(false);
  const [expandedAngles, setExpandedAngles] = useState<ExpandedQueryAngle[]>([]);
  const [isSweepingAngles, setIsSweepingAngles] = useState(false);

  // Links / DOI / Bookmark Resolver state
  const [linksInput, setLinksInput] = useState('');
  const [isResolvingLinks, setIsResolvingLinks] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [unresolvedLinks, setUnresolvedLinks] = useState<
    Array<{ input: string; reason: string }>
  >([]);

  // PDF Upload state
  const [isUploadingPdf, setIsUploadingPdf] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [pdfStatusText, setPdfStatusText] = useState<string | null>(null);
  const [isDraggingPdf, setIsDraggingPdf] = useState(false);
  const pdfInputRef = useRef<HTMLInputElement | null>(null);

  // BibTeX & Manual state
  const [bibtexText, setBibtexText] = useState('');
  const [manualTitle, setManualTitle] = useState('');
  const [manualAuthors, setManualAuthors] = useState('');
  const [manualYear, setManualYear] = useState('2025');
  const [manualVenue, setManualVenue] = useState('');
  const [manualAbstract, setManualAbstract] = useState('');

  // Corpus table filter & side-by-side comparison state
  const [corpusFilter, setCorpusFilter] = useState('');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isCompareOpen, setIsCompareOpen] = useState(false);

  // Keyboard shortcut '/' to focus search input
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === '/' && !isEditing) {
        e.preventDefault();
        setMode('search');
        setTimeout(() => searchInputRef.current?.focus(), 0);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Keep compareIds clean if papers are removed
  useEffect(() => {
    const valid = new Set(papers.map((p) => p.id));
    setCompareIds((prev) => prev.filter((id) => valid.has(id)));
  }, [papers]);

  // Synchronize silent demo choreography when demo mode is active
  useEffect(() => {
    if (!demoScene) {
      setIsCompareOpen(false);
      return;
    }
    if (demoScene.tab !== 'corpus') {
      setIsCompareOpen(false);
      return;
    }
    if (demoScene.corpusMode) {
      setMode(demoScene.corpusMode);
    }
    if (demoScene.showExpandedAngles) {
      setQuery(DEMO_SEARCH_QUERY);
      setExpandedAngles(DEMO_EXPANDED_ANGLES);
    } else {
      setExpandedAngles([]);
    }
    if (demoScene.showSearchResults) {
      setSearchResults(DEMO_SEARCH_HITS);
    } else {
      setSearchResults([]);
    }
    if (demoScene.corpusMode === 'links') {
      setLinksInput(
        'https://arxiv.org/abs/2602.04419\n10.1038/s41746-025-01418-2\n10.1016/j.jbi.2025.104612'
      );
    }
    if (demoScene.openCompareModal) {
      const sampleIds = papers.slice(0, 3).map((p) => p.id);
      setCompareIds(sampleIds);
      setIsCompareOpen(sampleIds.length >= 2);
    } else {
      setIsCompareOpen(false);
    }
  }, [demoScene, papers]);

  const existingIdsAndTitles = useMemo(() => {
    const ids = new Set<string>();
    const titles = new Set<string>();
    for (const p of papers) {
      ids.add(p.id);
      titles.add(p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80));
    }
    return { ids, titles };
  }, [papers]);

  const isAlreadyInCorpus = (candidate: Paper): boolean => {
    if (existingIdsAndTitles.ids.has(candidate.id)) return true;
    const key = candidate.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
    return existingIdsAndTitles.titles.has(key);
  };

  const getActiveSourcesList = (): string[] =>
    (Object.keys(sources) as Array<keyof typeof sources>).filter((k) => sources[k]);

  const fetchPapersForQuery = async (
    q: string,
    limit = 12
  ): Promise<PaperSearchResponse> => {
    const activeSources = getActiveSourcesList();
    const params = new URLSearchParams({
      q,
      sources: activeSources.join(','),
      limit: String(limit),
    });
    if (yearFrom) params.set('yearFrom', yearFrom);

    const res = await fetch(`/api/papers/search?${params.toString()}`);
    const data = await readJsonResponse<PaperSearchResponse>(res);
    if (!res.ok) {
      throw new Error(data.error || 'Academic search failed.');
    }
    return data;
  };

  const runAcademicSearch = async (overrideQuery?: string) => {
    const activeQuery = (overrideQuery ?? query).trim();
    if (activeQuery.length < 2) {
      setSearchError('Enter at least 2 characters to search scholarly databases.');
      return;
    }

    if (getActiveSourcesList().length === 0) {
      setSearchError('Select at least one free academic database.');
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    setSelectedResultIds(new Set());

    try {
      const data = await fetchPapersForQuery(activeQuery, 12);
      setSearchResults(data.papers || []);
      setSourceStatus(data.sourceStatus || null);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Unable to reach academic search endpoints.'
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleExpandKeywords = async () => {
    const cleaned = query.trim();
    if (cleaned.length < 3) {
      setSearchError(
        'Enter a research question or topic first to generate multi-angle keyword expansions.'
      );
      return;
    }
    setIsExpanding(true);
    setSearchError(null);
    try {
      const res = await fetch('/api/papers/expand-query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: cleaned }),
      });
      const data = await readJsonResponse<{ angles?: ExpandedQueryAngle[] }>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Unable to expand search keywords.');
      }
      setExpandedAngles(data.angles || []);
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Keyword expansion failed.'
      );
    } finally {
      setIsExpanding(false);
    }
  };

  const handleSweepAllAngles = async () => {
    if (expandedAngles.length === 0) return;
    if (getActiveSourcesList().length === 0) {
      setSearchError('Select at least one free academic database.');
      return;
    }
    setIsSweepingAngles(true);
    setSearchError(null);
    setSelectedResultIds(new Set());

    try {
      const responses = await Promise.all(
        expandedAngles.map((a) =>
          fetchPapersForQuery(a.query, 6).catch(() => ({
            papers: [] as Paper[],
            sourceStatus: null,
          }))
        )
      );
      const seenTitles = new Set<string>();
      const merged: Paper[] = [];
      for (const resp of responses) {
        for (const p of resp.papers) {
          const key = p.title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 80);
          if (!seenTitles.has(key)) {
            seenTitles.add(key);
            merged.push(p);
          }
        }
      }
      setSearchResults(merged);
      onNotify(
        `Swept ${expandedAngles.length} keyword angles and found ${merged.length} unique papers.`
      );
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : 'Multi-angle sweep failed.'
      );
    } finally {
      setIsSweepingAngles(false);
    }
  };

  useEffect(() => {
    if (pendingSearchQuery) {
      setMode('search');
      setQuery(pendingSearchQuery);
      void runAcademicSearch(pendingSearchQuery);
      onClearPendingSearch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingSearchQuery]);

  const toggleResultSelection = (id: string) => {
    setSelectedResultIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleAddSelectedResults = () => {
    const chosen = searchResults.filter(
      (p) => selectedResultIds.has(p.id) && !isAlreadyInCorpus(p)
    );
    if (chosen.length === 0) return;
    const added = onAddPapers(chosen);
    setSelectedResultIds(new Set());
    if (added > 0) {
      onNotify(`Added ${added} paper${added === 1 ? '' : 's'} to your review.`);
    }
  };

  const handleResolveLinks = async () => {
    const lines = linksInput
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setLinkError('Paste at least one DOI, arXiv URL, OpenAlex URL, or paper title.');
      return;
    }

    setIsResolvingLinks(true);
    setLinkError(null);
    setUnresolvedLinks([]);

    try {
      const res = await fetch('/api/papers/resolve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: lines }),
      });
      const data = await readJsonResponse<ResolveLinksResponse>(res);
      if (!res.ok) {
        throw new Error(data.error || 'Unable to resolve links.');
      }
      const added = data.papers.length > 0 ? onAddPapers(data.papers) : 0;
      setUnresolvedLinks(data.unresolved || []);
      if (added > 0) {
        onNotify(`Resolved and imported ${added} bookmarked paper${added === 1 ? '' : 's'}.`);
        if ((data.unresolved || []).length === 0) {
          setLinksInput('');
        }
      } else if (data.papers.length > 0) {
        onNotify('Resolved papers are already in your review corpus.');
      }
    } catch (err) {
      setLinkError(
        err instanceof Error ? err.message : 'Unable to resolve the pasted references.'
      );
    } finally {
      setIsResolvingLinks(false);
    }
  };

  const handlePdfFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setPdfError(null);
    setIsUploadingPdf(true);

    const addedPapers: Paper[] = [];
    const fileArray = Array.from(files).slice(0, 5);

    try {
      for (let i = 0; i < fileArray.length; i++) {
        const file = fileArray[i];
        if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
          setPdfError(`Skipped "${file.name}" — only PDF files are supported here.`);
          continue;
        }
        if (file.size > 15 * 1024 * 1024) {
          setPdfError(`"${file.name}" exceeds the 15 MB upload limit.`);
          continue;
        }

        setPdfStatusText(
          `Reading PDF ${i + 1} of ${fileArray.length}: ${file.name}…`
        );

        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = String(reader.result || '');
            const commaIdx = result.indexOf(',');
            resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
          };
          reader.onerror = () => reject(new Error('Failed to read local file.'));
          reader.readAsDataURL(file);
        });

        const res = await fetch('/api/analyze/pdf', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileName: file.name, pdfBase64: base64 }),
        });
        const data = await readJsonResponse<{ paper?: Paper }>(res);
        if (!res.ok || !data.paper) {
          throw new Error(data.error || `Failed to extract metadata from ${file.name}`);
        }
        addedPapers.push(data.paper);
      }

      if (addedPapers.length > 0) {
        const count = onAddPapers(addedPapers);
        onNotify(
          `Extracted and added ${count} PDF paper${count === 1 ? '' : 's'} to your corpus.`
        );
      }
    } catch (err) {
      setPdfError(
        err instanceof Error ? err.message : 'Unable to process the uploaded PDF.'
      );
    } finally {
      setIsUploadingPdf(false);
      setPdfStatusText(null);
      if (pdfInputRef.current) pdfInputRef.current.value = '';
    }
  };

  const parsedBibPreview = useMemo(() => {
    if (!bibtexText.trim()) return [];
    return parseBibTeX(bibtexText);
  }, [bibtexText]);

  const handleImportBibTeX = () => {
    if (parsedBibPreview.length === 0) return;
    const count = onAddPapers(parsedBibPreview);
    setBibtexText('');
    onNotify(`Imported ${count} BibTeX paper${count === 1 ? '' : 's'} into your review.`);
  };

  const handleBibFileUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setBibtexText(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleManualAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTitle.trim()) return;
    const parsedYear = Number.parseInt(manualYear, 10);
    const paper: Paper = {
      id: `manual-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      title: manualTitle.trim(),
      authors: manualAuthors
        .split(/,|;|\sand\s/i)
        .map((s) => s.trim())
        .filter(Boolean),
      year:
        Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
          ? parsedYear
          : null,
      venue: manualVenue.trim() || 'Manual Bookmark',
      abstract: manualAbstract.trim(),
      source: 'manual',
    };
    if (paper.authors.length === 0) paper.authors = ['Unknown Author'];
    onAddPapers([paper]);
    setManualTitle('');
    setManualAuthors('');
    setManualVenue('');
    setManualAbstract('');
    onNotify('Added manual paper entry to your corpus.');
  };

  const availableMethods = useMemo(() => {
    const set = new Set<string>();
    for (const p of papers) {
      if (p.classification?.methodCategory) {
        set.add(p.classification.methodCategory);
      }
    }
    return Array.from(set).sort();
  }, [papers]);

  const filteredCorpus = useMemo(() => {
    const q = corpusFilter.trim().toLowerCase();
    return papers.filter((p) => {
      if (
        methodFilter !== 'all' &&
        p.classification?.methodCategory !== methodFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.authors.some((a) => a.toLowerCase().includes(q)) ||
        p.venue.toLowerCase().includes(q) ||
        (p.classification?.methodCategory || '').toLowerCase().includes(q) ||
        (p.classification?.domainCategory || '').toLowerCase().includes(q)
      );
    });
  }, [papers, corpusFilter, methodFilter]);

  const referenceIndexById = useMemo(() => {
    const map = new Map<string, number>();
    papers.forEach((p, idx) => map.set(p.id, idx + 1));
    return map;
  }, [papers]);

  const toggleComparePaper = (paperId: string) => {
    setCompareIds((prev) => {
      if (prev.includes(paperId)) return prev.filter((id) => id !== paperId);
      if (prev.length >= 4) {
        onNotify('You can compare up to 4 papers side-by-side at once.');
        return prev;
      }
      return [...prev, paperId];
    });
  };

  const compareEntries = useMemo(() => {
    return compareIds
      .map((id) => {
        const paper = papers.find((p) => p.id === id);
        if (!paper) return null;
        return { paper, refIndex: referenceIndexById.get(id) ?? 0 };
      })
      .filter((entry): entry is { paper: Paper; refIndex: number } => Boolean(entry));
  }, [compareIds, papers, referenceIndexById]);

  return (
    <div className="space-y-10">
      {/* Unified Paper Gathering Panel */}
      <section className="bg-surface border border-hairline rounded-lg overflow-hidden">
        <div className="px-6 pt-5 pb-4 border-b border-hairline flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-ink">
              Gather Literature
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Search 4 free scholarly indexes with AI keyword expansion, resolve bookmarked DOIs/URLs, upload PDFs, or import BibTeX.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Paper import methods"
            className="inline-flex items-center p-1 bg-stone-tint rounded-md self-start overflow-x-auto max-w-full"
          >
            {(
              [
                { id: 'search', label: 'Academic Search' },
                { id: 'links', label: 'Links & DOIs' },
                { id: 'pdf', label: 'Upload PDF' },
                { id: 'bibtex', label: 'BibTeX & Manual' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                role="tab"
                aria-selected={mode === tab.id}
                type="button"
                onClick={() => setMode(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors duration-150 ${
                  mode === tab.id
                    ? 'bg-surface text-ink shadow-xs'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Mode 1: Free Academic Search + Smart Keyword Expansion */}
        {mode === 'search' && (
          <div className="p-6 space-y-5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runAcademicSearch();
              }}
              className="flex flex-col lg:flex-row gap-3"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-ink-subtle absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Enter a topic or plain-English research question… (press / to focus)"
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Published since year"
                  value={yearFrom}
                  onChange={(e) => setYearFrom(e.target.value)}
                  className="px-3 py-2.5 text-sm bg-paper border border-hairline rounded-md text-ink focus:outline-none focus:border-forest"
                >
                  <option value="">Any year</option>
                  <option value="2025">2025+</option>
                  <option value="2024">2024+</option>
                  <option value="2022">2022+</option>
                  <option value="2020">2020+</option>
                  <option value="2018">2018+</option>
                </select>

                <button
                  type="button"
                  disabled={isExpanding || isSearching || isSweepingAngles}
                  onClick={() => void handleExpandKeywords()}
                  title="Generate 4 complementary search queries so you don't miss papers due to keyword choice"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-forest bg-paper border border-forest/30 hover:bg-stone-tint disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {isExpanding ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Compass className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{isExpanding ? 'Expanding…' : 'Expand Keywords'}</span>
                </button>

                <button
                  type="submit"
                  disabled={isSearching || isSweepingAngles}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  {isSearching ? (
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Search className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{isSearching ? 'Searching…' : 'Search Papers'}</span>
                </button>
              </div>
            </form>

            {/* AI-Expanded Multi-Angle Discovery Panel */}
            {expandedAngles.length > 0 && (
              <div className="border border-hairline rounded-md bg-paper/70 p-4 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-ink">
                      Multi-Angle Keyword Expansion
                    </h3>
                    <p className="text-xs text-ink-muted">
                      Avoid keyword blind spots by clicking an angle or sweeping all 4 queries across your selected databases.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={isSweepingAngles || isSearching}
                    onClick={() => void handleSweepAllAngles()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-50 rounded-md self-start whitespace-nowrap shrink-0 transition-colors"
                  >
                    {isSweepingAngles ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {isSweepingAngles ? 'Sweeping 4 Angles…' : 'Sweep All 4 Angles'}
                    </span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {expandedAngles.map((angle) => (
                    <button
                      key={angle.label}
                      type="button"
                      onClick={() => {
                        setQuery(angle.query);
                        void runAcademicSearch(angle.query);
                      }}
                      className="text-left p-3 bg-surface border border-hairline hover:border-forest/50 rounded-md transition-colors group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink-muted">
                          {angle.label}
                        </span>
                        <span className="text-[11px] font-medium text-forest group-hover:underline">
                          Run query
                        </span>
                      </div>
                      <div className="mt-1 font-mono text-xs text-ink font-medium">
                        {angle.query}
                      </div>
                      <p className="mt-1 text-xs text-ink-subtle leading-snug">
                        {angle.rationale}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Source toggles & quick suggestions */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-ink-subtle">Free Indexes:</span>
                {(
                  [
                    { key: 'openalex', label: 'OpenAlex' },
                    { key: 'arxiv', label: 'arXiv' },
                    { key: 'crossref', label: 'Crossref' },
                    { key: 'europepmc', label: 'Europe PMC' },
                  ] as const
                ).map((src) => (
                  <label
                    key={src.key}
                    className="inline-flex items-center gap-1.5 text-ink cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={sources[src.key]}
                      onChange={(e) =>
                        setSources((prev) => ({
                          ...prev,
                          [src.key]: e.target.checked,
                        }))
                      }
                      className="accent-forest rounded"
                    />
                    <span>{src.label}</span>
                  </label>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-ink-subtle">
                <span>Try:</span>
                {QUICK_TOPICS.map((topic, i) => (
                  <span key={topic} className="inline-flex items-center gap-2">
                    {i > 0 && <span aria-hidden="true">·</span>}
                    <button
                      type="button"
                      onClick={() => {
                        setQuery(topic);
                        void runAcademicSearch(topic);
                      }}
                      className="text-ink-muted hover:text-forest hover:underline transition-colors"
                    >
                      {topic}
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {searchError && (
              <div
                role="alert"
                className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
              >
                {searchError}
              </div>
            )}

            {/* Loading skeletons */}
            {(isSearching || isSweepingAngles) && (
              <div className="divide-y divide-hairline border-t border-hairline">
                {[1, 2, 3, 4].map((row) => (
                  <div key={row} className="py-4 animate-pulse space-y-2">
                    <div className="h-4 bg-stone-tint rounded w-2/3" />
                    <div className="h-3 bg-stone-tint rounded w-1/3" />
                    <div className="h-3 bg-stone-tint rounded w-5/6" />
                  </div>
                ))}
              </div>
            )}

            {/* Search results list */}
            {!isSearching && !isSweepingAngles && searchResults.length > 0 && (
              <div className="border-t border-hairline pt-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-ink-muted">
                    Showing{' '}
                    <span className="font-mono font-medium text-ink tabular-nums">
                      {searchResults.length}
                    </span>{' '}
                    deduplicated results
                    {sourceStatus &&
                      (sourceStatus.openalex === 'error' ||
                        sourceStatus.arxiv === 'error' ||
                        sourceStatus.crossref === 'error' ||
                        sourceStatus.europepmc === 'error') && (
                        <span className="ml-2 text-ochre">
                          · Some upstream sources timed out; showing available results.
                        </span>
                      )}
                  </div>

                  <div className="flex items-center gap-3">
                    {selectedResultIds.size > 0 && (
                      <button
                        type="button"
                        onClick={handleAddSelectedResults}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Add {selectedResultIds.size} Selected</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        const addable = searchResults
                          .filter((p) => !isAlreadyInCorpus(p))
                          .slice(0, 8);
                        if (addable.length === 0) return;
                        const count = onAddPapers(addable);
                        onNotify(`Added top ${count} papers to your review.`);
                      }}
                      className="text-xs font-medium text-forest hover:underline whitespace-nowrap shrink-0"
                    >
                      Add Top 8
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-hairline max-h-[430px] overflow-y-auto border border-hairline rounded-md bg-paper/40">
                  {searchResults.map((item) => {
                    const added = isAlreadyInCorpus(item);
                    const checked = selectedResultIds.has(item.id);
                    return (
                      <div
                        key={item.id}
                        className="px-4 py-3.5 flex items-start gap-3.5 hover:bg-surface transition-colors"
                      >
                        <input
                          type="checkbox"
                          disabled={added}
                          checked={added || checked}
                          onChange={() => toggleResultSelection(item.id)}
                          aria-label={`Select ${item.title}`}
                          className="mt-1 accent-forest rounded shrink-0"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-4">
                            <h3 className="text-sm font-semibold text-ink leading-snug">
                              {item.title}
                            </h3>
                            <button
                              type="button"
                              disabled={added}
                              onClick={() => {
                                const count = onAddPapers([item]);
                                if (count > 0) {
                                  onNotify('Paper added to your review corpus.');
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                                added
                                  ? 'text-ink-subtle bg-stone-tint cursor-default'
                                  : 'text-forest border border-forest/30 hover:bg-forest hover:text-white'
                              }`}
                            >
                              {added ? (
                                <>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>In Corpus</span>
                                </>
                              ) : (
                                <>
                                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Add</span>
                                </>
                              )}
                            </button>
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                            <span>{item.authors.slice(0, 3).join(', ')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              {item.year ?? 'n.d.'}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[240px]">{item.venue}</span>
                            <span aria-hidden="true">·</span>
                            <span>{SOURCE_DISPLAY[item.source]}</span>
                            {typeof item.citationCount === 'number' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {item.citationCount.toLocaleString()} cites
                                </span>
                              </>
                            )}
                            {item.url && (
                              <>
                                <span aria-hidden="true">·</span>
                                <a
                                  href={item.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-forest hover:underline"
                                >
                                  <span>Link</span>
                                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                                </a>
                              </>
                            )}
                          </div>

                          {item.abstract && (
                            <p className="mt-1.5 text-xs text-ink-subtle line-clamp-2 leading-relaxed">
                              {item.abstract}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mode 2: Bulk Links / DOIs / Bookmarks Resolver */}
        {mode === 'links' && (
          <div className="p-6 space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Resolve Bookmarked Links, DOIs, arXiv IDs, or Titles
              </h3>
              <p className="text-xs text-ink-muted mt-0.5">
                Paste up to 15 lines at once (one per line). Lacuna automatically fetches metadata and abstracts from free OpenAlex, arXiv, and Crossref records.
              </p>
            </div>

            <textarea
              rows={6}
              value={linksInput}
              onChange={(e) => setLinksInput(e.target.value)}
              placeholder={
                'https://arxiv.org/abs/2305.10601\n10.1038/s41586-023-06291-2\nhttps://doi.org/10.1145/3589132.3625640\nAttention Is All You Need'
              }
              className="w-full rounded-md border border-hairline bg-paper px-3.5 py-2.5 font-mono text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-ink-subtle">
                Supports arXiv URLs/IDs, DOIs, OpenAlex links, and full paper titles.
              </span>
              <button
                type="button"
                disabled={isResolvingLinks || !linksInput.trim()}
                onClick={() => void handleResolveLinks()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-45 rounded-md transition-colors whitespace-nowrap shrink-0"
              >
                {isResolvingLinks ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>
                  {isResolvingLinks ? 'Resolving Links…' : 'Resolve & Add to Corpus'}
                </span>
              </button>
            </div>

            {linkError && (
              <div
                role="alert"
                className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
              >
                {linkError}
              </div>
            )}

            {unresolvedLinks.length > 0 && (
              <div className="px-4 py-3 text-xs text-ochre bg-ochre-wash/50 border border-ochre/25 rounded-md space-y-1">
                <div className="font-semibold">
                  Could not automatically resolve {unresolvedLinks.length} line
                  {unresolvedLinks.length === 1 ? '' : 's'}:
                </div>
                <ul className="list-disc pl-4 space-y-0.5 text-ink">
                  {unresolvedLinks.map((u, idx) => (
                    <li key={idx}>
                      <span className="font-mono">{u.input}</span> — {u.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Mode 3: Local PDF Upload */}
        {mode === 'pdf' && (
          <div className="p-6 space-y-4">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingPdf(true);
              }}
              onDragLeave={() => setIsDraggingPdf(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingPdf(false);
                void handlePdfFiles(e.dataTransfer.files);
              }}
              className={`border border-dashed rounded-lg px-6 py-10 text-center transition-colors ${
                isDraggingPdf
                  ? 'border-forest bg-stone-tint/70'
                  : 'border-hairline bg-paper/60'
              }`}
            >
              <input
                ref={pdfInputRef}
                type="file"
                accept=".pdf,application/pdf"
                multiple
                onChange={(e) => void handlePdfFiles(e.target.files)}
                className="sr-only"
                id="pdf-upload-input"
              />
              <FileUp
                className="w-7 h-7 text-ink-muted mx-auto mb-3"
                aria-hidden="true"
              />
              <p className="text-sm font-medium text-ink">
                Drop academic PDF papers here (up to 5 files at once, 15 MB max each)
              </p>
              <p className="text-xs text-ink-muted mt-1 max-w-md mx-auto">
                Lacuna reads each PDF directly with free-tier Gemini AI to extract title, authors, method, dataset, findings, and stated limitations.
              </p>
              <div className="mt-4">
                <label
                  htmlFor="pdf-upload-input"
                  className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors cursor-pointer ${
                    isUploadingPdf ? 'opacity-50 pointer-events-none' : ''
                  }`}
                >
                  {isUploadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{isUploadingPdf ? 'Extracting PDF…' : 'Choose PDF Files'}</span>
                </label>
              </div>
              {pdfStatusText && (
                <p className="mt-3 text-xs text-forest font-medium">{pdfStatusText}</p>
              )}
            </div>

            {pdfError && (
              <div
                role="alert"
                className="px-4 py-3 text-sm text-red-800 bg-red-50 border border-red-200 rounded-md"
              >
                {pdfError}
              </div>
            )}
          </div>
        )}

        {/* Mode 4: BibTeX & Manual Entry */}
        {mode === 'bibtex' && (
          <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-hairline">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-ink">
                  Import BibTeX (.bib)
                </h3>
                <label className="text-xs font-medium text-forest hover:underline cursor-pointer">
                  Load .bib file
                  <input
                    type="file"
                    accept=".bib,.txt"
                    className="sr-only"
                    onChange={(e) => handleBibFileUpload(e.target.files?.[0])}
                  />
                </label>
              </div>
              <textarea
                rows={7}
                value={bibtexText}
                onChange={(e) => setBibtexText(e.target.value)}
                placeholder={'@article{smith2025,\n  title = {Example Study Title},\n  author = {Jane Smith and John Doe},\n  year = {2025},\n  journal = {Journal of Research},\n  abstract = {Paste abstract or notes here...}\n}'}
                className="w-full rounded-md border border-hairline bg-paper px-3 py-2.5 font-mono text-xs text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
              />
              <div className="flex items-center justify-between">
                <span className="text-xs text-ink-muted">
                  {parsedBibPreview.length > 0 ? (
                    <>
                      Detected{' '}
                      <span className="font-mono font-medium text-ink tabular-nums">
                        {parsedBibPreview.length}
                      </span>{' '}
                      valid entr{parsedBibPreview.length === 1 ? 'y' : 'ies'}
                    </>
                  ) : (
                    'Paste entries exported from Zotero, Google Scholar, or Mendeley'
                  )}
                </span>
                <button
                  type="button"
                  disabled={parsedBibPreview.length === 0}
                  onClick={handleImportBibTeX}
                  className="px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-45 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Import Entries
                </button>
              </div>
            </div>

            <form onSubmit={handleManualAdd} className="pt-6 lg:pt-0 lg:pl-8 space-y-3">
              <h3 className="text-sm font-semibold text-ink">
                Add Single Paper or Bookmark
              </h3>
              <input
                type="text"
                required
                value={manualTitle}
                onChange={(e) => setManualTitle(e.target.value)}
                placeholder="Paper title"
                className="w-full px-3 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <input
                  type="text"
                  value={manualAuthors}
                  onChange={(e) => setManualAuthors(e.target.value)}
                  placeholder="Authors (comma separated)"
                  className="sm:col-span-2 px-3 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
                />
                <input
                  type="number"
                  value={manualYear}
                  onChange={(e) => setManualYear(e.target.value)}
                  placeholder="Year"
                  className="px-3 py-2 text-sm font-mono tabular-nums bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
                />
              </div>
              <input
                type="text"
                value={manualVenue}
                onChange={(e) => setManualVenue(e.target.value)}
                placeholder="Journal, conference, or source"
                className="w-full px-3 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
              />
              <textarea
                rows={3}
                value={manualAbstract}
                onChange={(e) => setManualAbstract(e.target.value)}
                placeholder="Paste abstract, key method, or noted limitations…"
                className="w-full px-3 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
              />
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Add to Corpus
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* Collected Corpus Table */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Review Corpus
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              <span className="font-mono tabular-nums text-ink font-medium">
                {papers.length}
              </span>{' '}
              paper{papers.length === 1 ? '' : 's'} collected · Click any row to inspect details, or check 2–4 papers to compare side-by-side.
            </p>
          </div>

          {papers.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {compareIds.length >= 2 && (
                <button
                  type="button"
                  onClick={() => setIsCompareOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Compare Selected ({compareIds.length})</span>
                </button>
              )}

              {compareIds.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCompareIds([])}
                  className="text-xs text-ink-subtle hover:text-ink whitespace-nowrap"
                >
                  Clear ({compareIds.length})
                </button>
              )}

              <div className="relative">
                <Search
                  className="w-3.5 h-3.5 text-ink-subtle absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={corpusFilter}
                  onChange={(e) => setCorpusFilter(e.target.value)}
                  placeholder="Filter corpus…"
                  className="pl-8 pr-3 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest w-48"
                />
              </div>

              {availableMethods.length > 0 && (
                <select
                  aria-label="Filter by classified method"
                  value={methodFilter}
                  onChange={(e) => setMethodFilter(e.target.value)}
                  className="px-3 py-1.5 text-xs bg-surface border border-hairline rounded-md text-ink focus:outline-none focus:border-forest"
                >
                  <option value="all">All Methods</option>
                  {availableMethods.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              )}
            </div>
          )}
        </div>

        {papers.length === 0 ? (
          <div className="bg-surface border border-hairline rounded-lg px-8 py-14 text-center">
            <h3 className="font-serif text-lg font-medium text-ink">
              No papers in this review yet
            </h3>
            <p className="text-sm text-ink-muted mt-1.5 max-w-md mx-auto">
              Search OpenAlex, arXiv, Crossref, or Europe PMC above, paste bookmarked DOIs/URLs, upload local PDFs, or import BibTeX. Once you add 2 or more papers, click{' '}
              <span className="font-medium text-ink">Analyze Gaps</span> to build your coverage matrix and ranked gap briefs.
            </p>
          </div>
        ) : (
          <div className="bg-surface border border-hairline rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-hairline bg-stone-tint/60 text-xs font-semibold text-ink-muted">
                    <th className="py-3 pl-4 pr-2 w-9">
                      <span className="sr-only">Compare</span>
                    </th>
                    <th className="py-3 px-2 w-12">Ref</th>
                    <th className="py-3 px-3">Paper & Bibliographic Metadata</th>
                    <th className="py-3 px-3 w-48">Method</th>
                    <th className="py-3 px-3 w-48">Domain / Setting</th>
                    <th className="py-3 px-3 text-right w-20">Year</th>
                    <th className="py-3 pl-3 pr-5 text-right w-14">
                      <span className="sr-only">Actions</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline text-sm">
                  {filteredCorpus.map((paper) => {
                    const refNum = referenceIndexById.get(paper.id) ?? 0;
                    const isChecked = compareIds.includes(paper.id);
                    return (
                      <tr
                        key={paper.id}
                        onClick={() => onInspectPaper(paper.id)}
                        className={`transition-colors cursor-pointer group ${
                          isChecked ? 'bg-paper' : 'hover:bg-paper/80'
                        }`}
                      >
                        <td
                          className="py-3.5 pl-4 pr-2 align-top"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleComparePaper(paper.id)}
                            aria-label={`Select ${paper.title} for comparison`}
                            className="mt-0.5 accent-forest rounded"
                          />
                        </td>
                        <td className="py-3.5 px-2 align-top font-mono text-xs text-ink-subtle tabular-nums">
                          [{refNum}]
                        </td>
                        <td className="py-3.5 px-3 align-top">
                          <div className="font-medium text-ink group-hover:text-forest transition-colors leading-snug">
                            {paper.title}
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                            <span>{paper.authors.slice(0, 3).join(', ')}</span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-[240px]">{paper.venue}</span>
                            <span aria-hidden="true">·</span>
                            <span>{SOURCE_DISPLAY[paper.source]}</span>
                            {typeof paper.citationCount === 'number' && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono tabular-nums">
                                  {paper.citationCount.toLocaleString()} cites
                                </span>
                              </>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs text-ink">
                          {paper.classification ? (
                            paper.classification.methodCategory
                          ) : (
                            <span className="text-ink-subtle">Pending analysis</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top text-xs text-ink">
                          {paper.classification ? (
                            paper.classification.domainCategory
                          ) : (
                            <span className="text-ink-subtle">—</span>
                          )}
                        </td>
                        <td className="py-3.5 px-3 align-top text-right font-mono text-xs text-ink-muted tabular-nums">
                          {paper.year ?? '—'}
                        </td>
                        <td
                          className="py-3.5 pl-3 pr-5 align-top text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => onRemovePaper(paper.id)}
                            aria-label={`Remove ${paper.title}`}
                            className="p-1.5 text-ink-subtle hover:text-red-700 rounded transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredCorpus.length === 0 && (
                    <tr>
                      <td
                        colSpan={7}
                        className="py-10 text-center text-sm text-ink-muted"
                      >
                        No papers match the current filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {isCompareOpen && (
        <CompareModal
          papers={compareEntries}
          onClose={() => setIsCompareOpen(false)}
          onInspectPaper={onInspectPaper}
        />
      )}
    </div>
  );
}
