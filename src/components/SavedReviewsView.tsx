import { useState } from 'react';
import {
  BookOpen,
  Copy,
  Download,
  FileJson,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ResearchReview } from '../types.ts';
import { SAMPLE_REVIEWS } from '../data/sampleReviews.ts';
import {
  exportReviewAsBibTeX,
  exportReviewAsCsv,
  exportReviewAsJson,
  exportReviewAsMarkdown,
  parseImportedReviewJson,
} from '../utils/exporters.ts';

interface SavedReviewsViewProps {
  reviews: ResearchReview[];
  activeReviewId: string;
  onSelectReview: (id: string) => void;
  onCreateReview: (title: string, question: string) => void;
  onImportReview: (review: ResearchReview) => void;
  onDuplicateReview: (id: string) => void;
  onDeleteReview: (id: string) => void;
  onLoadSampleReview: (sampleId: string) => void;
  onNotify: (message: string) => void;
}

export function SavedReviewsView({
  reviews,
  activeReviewId,
  onSelectReview,
  onCreateReview,
  onImportReview,
  onDuplicateReview,
  onDeleteReview,
  onLoadSampleReview,
  onNotify,
}: SavedReviewsViewProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newQuestion, setNewQuestion] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onCreateReview(trimmed, newQuestion.trim());
    setNewTitle('');
    setNewQuestion('');
  };

  const handleJsonImport = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseImportedReviewJson(String(reader.result || ''));
      if (!parsed) {
        onNotify('Invalid workspace file — please choose a .lacuna.json backup.');
        return;
      }
      onImportReview(parsed);
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 border-b border-hairline pb-6">
        <div>
          <h2 className="font-serif text-2xl font-semibold text-ink">
            Saved Literature Reviews
          </h2>
          <p className="mt-1 text-sm text-ink-muted">
            All reviews persist locally in your browser at zero cost. Export portable Markdown, CSV, BibTeX, or shareable workspace JSON files anytime.
          </p>
        </div>

        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors self-start whitespace-nowrap shrink-0 cursor-pointer">
          <Upload className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Import Workspace (.json)</span>
          <input
            type="file"
            accept=".json,application/json"
            className="sr-only"
            onChange={(e) => {
              handleJsonImport(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
        </label>
      </div>

      {/* Create New Review Form */}
      <form
        onSubmit={handleCreate}
        className="bg-surface border border-hairline rounded-lg p-6 space-y-4"
      >
        <h3 className="font-serif text-lg font-semibold text-ink">
          Start a New Literature Review
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="new-review-title"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Topic or Thesis Area
            </label>
            <input
              id="new-review-title"
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., Federated Learning Privacy in Rural Hospitals"
              className="w-full px-3.5 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
            />
          </div>
          <div>
            <label
              htmlFor="new-review-question"
              className="block text-xs font-medium text-ink-muted mb-1.5"
            >
              Guiding Question (optional)
            </label>
            <input
              id="new-review-question"
              type="text"
              value={newQuestion}
              onChange={(e) => setNewQuestion(e.target.value)}
              placeholder="e.g., Which privacy defenses break down under non-IID small-clinic data?"
              className="w-full px-3.5 py-2 text-sm bg-paper border border-hairline rounded-md text-ink placeholder:text-ink-subtle focus:outline-none focus:border-forest"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Create Review</span>
          </button>
        </div>
      </form>

      {/* Saved Reviews List */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-ink-muted">
          Your Saved Workspaces ({reviews.length})
        </h3>
        <div className="bg-surface border border-hairline rounded-lg divide-y divide-hairline">
          {reviews.map((review) => {
            const isActive = review.id === activeReviewId;
            const gapCount = review.analysis?.gaps.length ?? 0;
            const isConfirming = confirmDeleteId === review.id;
            return (
              <div
                key={review.id}
                className={`p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 transition-colors ${
                  isActive ? 'bg-paper/70' : 'hover:bg-paper/40'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-ink-muted">
                    {isActive && (
                      <>
                        <span className="font-semibold text-forest">Active Review</span>
                        <span aria-hidden="true">·</span>
                      </>
                    )}
                    <span className="font-mono tabular-nums">
                      {review.papers.length} papers
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">{gapCount} gaps</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {review.shortlistedGapIds.length} shortlisted
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Updated {new Date(review.updatedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <h3 className="font-serif text-lg font-semibold text-ink truncate">
                    {review.title}
                  </h3>

                  {review.researchQuestion && (
                    <p className="text-xs text-ink-muted line-clamp-2 max-w-2xl">
                      {review.researchQuestion}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => onSelectReview(review.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-forest hover:bg-forest-hover rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Open</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      exportReviewAsMarkdown(review);
                      onNotify('Downloaded Markdown gap brief (.md).');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.md</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportReviewAsCsv(review);
                      onNotify('Downloaded corpus spreadsheet (.csv).');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.csv</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportReviewAsBibTeX(review);
                      onNotify('Downloaded BibTeX bibliography (.bib).');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.bib</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      exportReviewAsJson(review);
                      onNotify('Downloaded full workspace backup (.lacuna.json).');
                    }}
                    title="Export full workspace backup (.lacuna.json)"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-ink bg-surface border border-hairline hover:bg-stone-tint rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <FileJson className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>.json</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onDuplicateReview(review.id)}
                    title="Duplicate review"
                    aria-label={`Duplicate ${review.title}`}
                    className="p-1.5 text-ink-muted hover:text-ink border border-hairline rounded-md bg-surface hover:bg-stone-tint transition-colors"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>

                  {reviews.length > 1 &&
                    (isConfirming ? (
                      <div className="inline-flex items-center gap-1.5 pl-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteReview(review.id);
                            setConfirmDeleteId(null);
                          }}
                          className="px-2.5 py-1.5 text-xs font-medium text-white bg-red-700 hover:bg-red-800 rounded-md whitespace-nowrap"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-1.5 text-xs text-ink-muted hover:text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(review.id)}
                        title="Delete review"
                        aria-label={`Delete ${review.title}`}
                        className="p-1.5 text-ink-muted hover:text-red-700 border border-hairline rounded-md bg-surface hover:bg-red-50 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    ))}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Curated Sample Templates */}
      <section className="space-y-3">
        <h3 className="text-xs font-semibold text-ink-muted">
          Curated Sample Literature Reviews
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {SAMPLE_REVIEWS.map((sample) => (
            <div
              key={sample.id}
              className="bg-surface border border-hairline rounded-lg p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs text-ink-subtle font-mono tabular-nums">
                  {sample.papers.length} papers · {sample.analysis?.gaps.length ?? 0} gaps
                </div>
                <h4 className="font-serif text-base font-semibold text-ink">
                  {sample.title}
                </h4>
                <p className="text-xs text-ink-muted leading-relaxed">
                  {sample.researchQuestion}
                </p>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => onLoadSampleReview(sample.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-forest bg-paper border border-forest/30 hover:bg-forest hover:text-white rounded-md transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open Sample</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
