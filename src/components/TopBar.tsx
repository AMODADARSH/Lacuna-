import { Loader2, Sparkles } from 'lucide-react';
import type { ActiveTab } from '../types.ts';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  paperCount: number;
  gapCount: number;
  reviewCount: number;
  isAnalyzing: boolean;
  onAnalyze: () => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'corpus', label: 'Corpus' },
  { id: 'matrix', label: 'Coverage Matrix' },
  { id: 'gaps', label: 'Research Gaps' },
  { id: 'reviews', label: 'Saved Reviews' },
];

export function TopBar({
  activeTab,
  onSelectTab,
  paperCount,
  gapCount,
  reviewCount,
  isAnalyzing,
  onAnalyze,
}: TopBarProps) {
  const getCountLabel = (id: ActiveTab): string | null => {
    if (id === 'corpus') return String(paperCount);
    if (id === 'gaps' && gapCount > 0) return String(gapCount);
    if (id === 'reviews') return String(reviewCount);
    return null;
  };

  return (
    <header className="sticky top-0 z-30 bg-paper/95 backdrop-blur-sm border-b border-hairline">
      <div className="max-w-[1380px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('corpus')}
          className="font-serif text-2xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest"
        >
          Lacuna
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Workspace views"
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const count = getCountLabel(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-forest ${
                  isActive
                    ? 'text-ink'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                <span>{item.label}</span>
                {count !== null && (
                  <span className="ml-1.5 font-mono text-xs tabular-nums text-ink-subtle">
                    {count}
                  </span>
                )}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-forest"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onAnalyze}
            disabled={isAnalyzing || paperCount < 2}
            title={
              paperCount < 2
                ? 'Add at least 2 papers to classify patterns and detect gaps'
                : 'Classify papers and synthesize research gaps'
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-forest hover:bg-forest-hover disabled:opacity-45 disabled:cursor-not-allowed rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-forest"
          >
            {isAnalyzing ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isAnalyzing ? 'Analyzing…' : 'Analyze Gaps'}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
