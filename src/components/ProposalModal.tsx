import { useEffect, useState } from 'react';
import { Check, Copy, RefreshCw, X } from 'lucide-react';
import type { Paper, ProposalBrief } from '../types.ts';

interface ProposalModalProps {
  brief: ProposalBrief | null;
  papers: Paper[];
  isGenerating: boolean;
  onClose: () => void;
  onRegenerate: () => void;
  onInspectPaper: (paperId: string) => void;
  onNotify: (message: string) => void;
}

export function ProposalModal({
  brief,
  papers,
  isGenerating,
  onClose,
  onRegenerate,
  onInspectPaper,
  onNotify,
}: ProposalModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!brief) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [brief, onClose]);

  if (!brief) return null;

  // Render inline [n] citations as clickable buttons opening PaperDrawer
  const renderWithCitations = (text: string) => {
    const parts = text.split(/(\[\d+\])/g);
    return parts.map((part, idx) => {
      const match = part.match(/^\[(\d+)\]$/);
      if (match) {
        const refNum = Number.parseInt(match[1], 10);
        const paper = papers[refNum - 1];
        if (paper) {
          return (
            <button
              key={idx}
              type="button"
              onClick={() => onInspectPaper(paper.id)}
              title={paper.title}
              className="font-mono text-xs font-medium text-forest hover:underline mx-0.5 tabular-nums"
            >
              [{refNum}]
            </button>
          );
        }
      }
      return <span key={idx}>{part}</span>;
    });
  };

  const handleCopyMarkdown = async () => {
    const md = [
      `# ${brief.title}`,
      '',
      `## Problem Statement`,
      brief.problemStatement,
      '',
      `## Literature Synthesis`,
      brief.literatureSynthesis,
      '',
      `## Proposed Methodology`,
      brief.proposedMethodology,
      '',
      `## Evaluation Plan`,
      brief.evaluationPlan,
      '',
      `## Expected Contribution`,
      brief.expectedContribution,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(md);
      setCopied(true);
      onNotify('Copied proposal brief as Markdown.');
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access unavailable in this browser context.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[1px] flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Draft research proposal brief"
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-surface border border-hairline rounded-lg flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-hairline flex items-center justify-between gap-4">
          <div>
            <div className="text-xs text-ink-subtle">
              Draft Proposal Brief · Generated{' '}
              {new Date(brief.generatedAt).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </div>
            <h2 className="font-serif text-xl font-semibold text-ink mt-0.5 leading-snug">
              {brief.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close proposal brief"
            className="p-2 text-ink-muted hover:text-ink rounded-md transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 sm:px-8 py-6 space-y-6">
          {[
            { heading: '01. Problem Statement', body: brief.problemStatement },
            { heading: '02. Literature Synthesis', body: brief.literatureSynthesis },
            { heading: '03. Proposed Methodology', body: brief.proposedMethodology },
            { heading: '04. Evaluation Plan', body: brief.evaluationPlan },
            { heading: '05. Expected Contribution', body: brief.expectedContribution },
          ].map((sec, i) => (
            <section
              key={sec.heading}
              className={i > 0 ? 'pt-5 border-t border-hairline' : ''}
            >
              <h3 className="font-serif text-base font-semibold text-ink mb-2">
                {sec.heading}
              </h3>
              <p className="text-sm text-ink leading-relaxed max-w-[68ch]">
                {renderWithCitations(sec.body)}
              </p>
            </section>
          ))}
        </div>

        <div className="px-6 py-3.5 border-t border-hairline bg-paper flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            disabled={isGenerating}
            onClick={onRegenerate}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink disabled:opacity-50 transition-colors"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isGenerating ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isGenerating ? 'Regenerating…' : 'Regenerate Draft'}</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => void handleCopyMarkdown()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copied Markdown</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Copy Markdown</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
