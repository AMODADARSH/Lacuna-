import { useEffect, useRef } from 'react';
import { ExternalLink, FileText, Trash2, X } from 'lucide-react';
import type { Paper } from '../types.ts';

interface PaperDrawerProps {
  paper: Paper | null;
  referenceIndex: number | null;
  availableMethods: string[];
  availableDomains: string[];
  onClose: () => void;
  onUpdateNotes: (paperId: string, notes: string) => void;
  onUpdateClassification: (
    paperId: string,
    methodCategory: string,
    domainCategory: string
  ) => void;
  onRemovePaper: (paperId: string) => void;
}

const SOURCE_LABELS: Record<Paper['source'], string> = {
  openalex: 'OpenAlex',
  arxiv: 'arXiv',
  crossref: 'Crossref',
  europepmc: 'Europe PMC',
  pdf: 'Uploaded PDF',
  bibtex: 'BibTeX Import',
  link: 'Resolved Link / DOI',
  manual: 'Manual Entry',
};

export function PaperDrawer({
  paper,
  referenceIndex,
  availableMethods,
  availableDomains,
  onClose,
  onUpdateNotes,
  onUpdateClassification,
  onRemovePaper,
}: PaperDrawerProps) {
  const closeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!paper) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    closeRef.current?.focus();
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paper, onClose]);

  if (!paper) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-ink/25 backdrop-blur-[1px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Paper details"
    >
      <aside
        className="w-full max-w-xl bg-surface h-full border-l border-hairline flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-ink-muted">
            {referenceIndex !== null && (
              <span className="font-mono font-medium text-ink tabular-nums">
                [{referenceIndex}]
              </span>
            )}
            <span>{SOURCE_LABELS[paper.source]}</span>
            {paper.year && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{paper.year}</span>
              </>
            )}
            {typeof paper.citationCount === 'number' && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {paper.citationCount.toLocaleString()} citations
                </span>
              </>
            )}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close paper inspector"
            className="p-2 text-ink-muted hover:text-ink rounded-md transition-colors focus-visible:outline-2 focus-visible:outline-forest"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          <div>
            <h2 className="font-serif text-xl font-semibold text-ink leading-snug">
              {paper.title}
            </h2>
            <p className="mt-2 text-sm text-ink-muted">
              {paper.authors.join(', ')}
            </p>
            <p className="mt-1 text-xs text-ink-subtle">{paper.venue}</p>

            {(paper.url || paper.pdfUrl || paper.doi) && (
              <div className="mt-4 flex flex-wrap items-center gap-4 text-xs font-medium">
                {paper.url && (
                  <a
                    href={paper.url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-forest hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open Record</span>
                  </a>
                )}
                {paper.pdfUrl && (
                  <a
                    href={paper.pdfUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-forest hover:underline"
                  >
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open-Access PDF</span>
                  </a>
                )}
                {paper.doi && (
                  <span className="font-mono text-ink-subtle">
                    DOI: {paper.doi}
                  </span>
                )}
              </div>
            )}
          </div>

          {paper.classification && (
            <div className="border-t border-hairline pt-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-semibold text-ink-muted tracking-wide">
                  Classified Pattern Profile
                </h3>
                {availableMethods.length > 0 && availableDomains.length > 0 && (
                  <span className="text-[11px] text-ink-subtle">
                    Editable · updates matrix live
                  </span>
                )}
              </div>
              <dl className="divide-y divide-hairline border-y border-hairline text-sm">
                <div className="py-2.5 grid grid-cols-3 gap-3 items-center">
                  <dt className="text-ink-subtle">Method</dt>
                  <dd className="col-span-2">
                    {availableMethods.length > 0 ? (
                      <select
                        aria-label="Assigned method category"
                        value={paper.classification.methodCategory}
                        onChange={(e) =>
                          onUpdateClassification(
                            paper.id,
                            e.target.value,
                            paper.classification!.domainCategory
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-medium text-ink bg-paper border border-hairline rounded focus:outline-none focus:border-forest"
                      >
                        {!availableMethods.includes(
                          paper.classification.methodCategory
                        ) && (
                          <option value={paper.classification.methodCategory}>
                            {paper.classification.methodCategory}
                          </option>
                        )}
                        {availableMethods.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-medium text-ink">
                        {paper.classification.methodCategory}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="py-2.5 grid grid-cols-3 gap-3 items-center">
                  <dt className="text-ink-subtle">Domain / Setting</dt>
                  <dd className="col-span-2">
                    {availableDomains.length > 0 ? (
                      <select
                        aria-label="Assigned domain category"
                        value={paper.classification.domainCategory}
                        onChange={(e) =>
                          onUpdateClassification(
                            paper.id,
                            paper.classification!.methodCategory,
                            e.target.value
                          )
                        }
                        className="w-full px-2.5 py-1.5 text-xs font-medium text-ink bg-paper border border-hairline rounded focus:outline-none focus:border-forest"
                      >
                        {!availableDomains.includes(
                          paper.classification.domainCategory
                        ) && (
                          <option value={paper.classification.domainCategory}>
                            {paper.classification.domainCategory}
                          </option>
                        )}
                        {availableDomains.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="font-medium text-ink">
                        {paper.classification.domainCategory}
                      </span>
                    )}
                  </dd>
                </div>
                <div className="py-2.5 grid grid-cols-3 gap-3">
                  <dt className="text-ink-subtle">Dataset / Scope</dt>
                  <dd className="col-span-2 text-ink">
                    {paper.classification.datasetOrSetting}
                  </dd>
                </div>
                {paper.classification.keyFinding && (
                  <div className="py-2.5 grid grid-cols-3 gap-3">
                    <dt className="text-ink-subtle">Key Finding</dt>
                    <dd className="col-span-2 text-ink leading-relaxed">
                      {paper.classification.keyFinding}
                    </dd>
                  </div>
                )}
              </dl>

              {paper.classification.limitations.length > 0 && (
                <div className="mt-5">
                  <h4 className="text-xs font-semibold text-ochre tracking-wide mb-2">
                    Extracted Limitations & Open Gaps
                  </h4>
                  <ul className="space-y-2 text-sm text-ink leading-relaxed list-disc pl-5">
                    {paper.classification.limitations.map((lim, idx) => (
                      <li key={idx}>{lim}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          <div className="border-t border-hairline pt-5">
            <h3 className="text-xs font-semibold text-ink-muted tracking-wide mb-2">
              Abstract
            </h3>
            <p className="text-sm text-ink leading-relaxed">
              {paper.abstract ||
                'No abstract was provided by the upstream index. You can paste key findings or limitations in Student Notes below to include them in gap classification.'}
            </p>
          </div>

          <div className="border-t border-hairline pt-5">
            <label
              htmlFor="paper-user-notes"
              className="block text-xs font-semibold text-ink-muted tracking-wide mb-2"
            >
              Student Reading Notes (included in next gap analysis)
            </label>
            <textarea
              id="paper-user-notes"
              rows={4}
              value={paper.userNotes || ''}
              onChange={(e) => onUpdateNotes(paper.id, e.target.value)}
              placeholder="Record observations, methodological caveats, or how this connects to your thesis..."
              className="w-full rounded-md border border-hairline bg-paper px-3 py-2.5 text-sm text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
            />
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-hairline bg-paper flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              onRemovePaper(paper.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-red-700 hover:text-red-800 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Remove from Review</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline rounded-md hover:bg-stone-tint transition-colors"
          >
            Done
          </button>
        </div>
      </aside>
    </div>
  );
}
