import { useEffect } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { Paper } from '../types.ts';

interface CompareModalProps {
  papers: Array<{ paper: Paper; refIndex: number }>;
  onClose: () => void;
  onInspectPaper: (paperId: string) => void;
}

export function CompareModal({
  papers,
  onClose,
  onInspectPaper,
}: CompareModalProps) {
  useEffect(() => {
    if (papers.length === 0) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [papers.length, onClose]);

  if (papers.length === 0) return null;

  const rows: Array<{
    label: string;
    render: (paper: Paper) => React.ReactNode;
  }> = [
    {
      label: 'Authors & Year',
      render: (p) => (
        <div className="space-y-0.5 text-xs">
          <div className="text-ink">{p.authors.slice(0, 3).join(', ')}</div>
          <div className="font-mono text-ink-subtle tabular-nums">
            {p.year ?? 'n.d.'} · {p.venue}
          </div>
        </div>
      ),
    },
    {
      label: 'Method Category',
      render: (p) => (
        <span className="text-xs font-medium text-ink">
          {p.classification?.methodCategory || 'Not classified yet'}
        </span>
      ),
    },
    {
      label: 'Domain / Setting',
      render: (p) => (
        <span className="text-xs font-medium text-ink">
          {p.classification?.domainCategory || 'Not classified yet'}
        </span>
      ),
    },
    {
      label: 'Dataset / Scope',
      render: (p) => (
        <span className="text-xs text-ink leading-relaxed">
          {p.classification?.datasetOrSetting || '—'}
        </span>
      ),
    },
    {
      label: 'Key Finding',
      render: (p) => (
        <p className="text-xs text-ink leading-relaxed">
          {p.classification?.keyFinding || p.abstract.slice(0, 220) || '—'}
        </p>
      ),
    },
    {
      label: 'Stated Limitations',
      render: (p) =>
        p.classification?.limitations?.length ? (
          <ul className="space-y-1.5 text-xs text-ink list-disc pl-4 leading-relaxed">
            {p.classification.limitations.map((lim, idx) => (
              <li key={idx}>{lim}</li>
            ))}
          </ul>
        ) : (
          <span className="text-xs text-ink-subtle">Run analysis to extract</span>
        ),
    },
    {
      label: 'Student Notes',
      render: (p) => (
        <p className="text-xs text-ink-muted leading-relaxed">
          {p.userNotes?.trim() || '—'}
        </p>
      ),
    },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[1px] flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Side-by-side paper comparison"
    >
      <div
        className="w-full max-w-6xl max-h-[88vh] bg-surface border border-hairline rounded-lg flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink">
              Side-by-Side Evidence Comparison
            </h2>
            <p className="text-xs text-ink-muted mt-0.5">
              Comparing{' '}
              <span className="font-mono tabular-nums text-ink font-medium">
                {papers.length}
              </span>{' '}
              papers across methods, datasets, findings, and limitations.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison modal"
            className="p-2 text-ink-muted hover:text-ink rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-auto">
          <table className="w-full border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-stone-tint/95 backdrop-blur-xs border-b border-hairline">
              <tr>
                <th className="py-3.5 px-5 text-xs font-semibold text-ink-muted w-40 border-r border-hairline align-top">
                  Dimension
                </th>
                {papers.map(({ paper, refIndex }) => (
                  <th
                    key={paper.id}
                    className="py-3.5 px-5 min-w-[230px] border-r last:border-r-0 border-hairline align-top"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs text-ink-subtle font-mono tabular-nums">
                      <span>[{refIndex}]</span>
                      {paper.url && (
                        <a
                          href={paper.url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-sans text-forest hover:underline"
                        >
                          <span>Source</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onInspectPaper(paper.id);
                      }}
                      className="mt-1 text-left font-serif text-sm font-semibold text-ink hover:text-forest transition-colors leading-snug"
                    >
                      {paper.title}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {rows.map((row) => (
                <tr key={row.label} className="align-top">
                  <th
                    scope="row"
                    className="py-4 px-5 text-xs font-semibold text-ink-muted bg-paper/60 border-r border-hairline"
                  >
                    {row.label}
                  </th>
                  {papers.map(({ paper }) => (
                    <td
                      key={paper.id}
                      className="py-4 px-5 border-r last:border-r-0 border-hairline"
                    >
                      {row.render(paper)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="px-6 py-3 border-t border-hairline bg-paper flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors"
          >
            Close Comparison
          </button>
        </div>
      </div>
    </div>
  );
}
