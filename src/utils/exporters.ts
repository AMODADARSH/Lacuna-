import type { ResearchReview } from '../types.ts';
import { serializeBibTeX } from './bibtex.ts';

function slugify(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'literature-review'
  );
}

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function exportReviewAsMarkdown(review: ResearchReview): void {
  const paperIndexMap = new Map<string, number>();
  review.papers.forEach((p, idx) => paperIndexMap.set(p.id, idx + 1));

  const formatCiteNums = (ids: string[]) =>
    ids
      .map((id) => paperIndexMap.get(id))
      .filter((n): n is number => typeof n === 'number')
      .map((n) => `[${n}]`)
      .join(', ');

  const lines: string[] = [];
  lines.push(`# ${review.title}`);
  lines.push('');
  if (review.researchQuestion) {
    lines.push(`**Guiding Question:** ${review.researchQuestion}`);
    lines.push('');
  }
  lines.push(
    `_Generated with Lacuna · ${review.papers.length} papers · ${new Date().toLocaleDateString()}_`
  );
  lines.push('');

  if (review.analysis) {
    lines.push('## Synthesis Overview');
    lines.push('');
    lines.push(review.analysis.synthesisSummary);
    lines.push('');

    lines.push('## Method × Domain Coverage Matrix');
    lines.push('');
    const header = ['Method \\ Domain', ...review.analysis.domains];
    lines.push(`| ${header.join(' | ')} |`);
    lines.push(`| ${header.map(() => '---').join(' | ')} |`);

    for (const method of review.analysis.methods) {
      const row = [method];
      for (const domain of review.analysis.domains) {
        const cell = review.analysis.matrixCells.find(
          (c) => c.method === method && c.domain === domain
        );
        const count = cell?.paperIds.length ?? 0;
        const label =
          cell?.status === 'gap_opportunity'
            ? `${count} (Gap)`
            : cell?.status === 'not_applicable'
              ? '—'
              : String(count);
        row.push(label);
      }
      lines.push(`| ${row.join(' | ')} |`);
    }
    lines.push('');

    if (review.analysis.recurringLimitations?.length) {
      lines.push('## Recurring Limitation Clusters');
      lines.push('');
      for (const lim of review.analysis.recurringLimitations) {
        lines.push(
          `- **${lim.theme}** (${formatCiteNums(lim.citedPaperIds) || 'Corpus'}): ${lim.summary}`
        );
      }
      lines.push('');
    }

    if (review.analysis.tensions?.length) {
      lines.push('## Cross-Paper Tensions & Trade-Offs');
      lines.push('');
      for (const tension of review.analysis.tensions) {
        lines.push(
          `### ${tension.topic} (${formatCiteNums(tension.citedPaperIds) || 'Corpus'})`
        );
        lines.push(`- **Position A:** ${tension.sideA}`);
        lines.push(`- **Position B:** ${tension.sideB}`);
        lines.push(`- **Research Implication:** ${tension.implication}`);
        lines.push('');
      }
    }

    lines.push('## Ranked Research Gap Proposals');
    lines.push('');
    for (const gap of review.analysis.gaps) {
      const isShortlisted = review.shortlistedGapIds.includes(gap.id);
      const citeNums = formatCiteNums(gap.citedPaperIds);

      lines.push(
        `### ${gap.rank}. ${gap.title}${isShortlisted ? ' (Shortlisted)' : ''}`
      );
      lines.push('');
      lines.push(
        `- **Type:** ${gap.gapType} · **Target Intersection:** ${gap.targetMethod} × ${gap.targetDomain}`
      );
      lines.push(`- **Evidence Basis:** ${gap.evidenceBasis}`);
      lines.push(`- **Supporting Citations:** ${citeNums || 'Corpus-wide'}`);
      lines.push('');
      lines.push(`**What Existing Work Covers:** ${gap.existingCoverageSummary}`);
      lines.push('');
      lines.push(`**What Is Missing:** ${gap.missingPiece}`);
      lines.push('');
      lines.push(`**Why This Matters:** ${gap.rationale}`);
      lines.push('');
      lines.push(`> **Suggested Research Question:** ${gap.suggestedQuestion}`);
      const note = review.notesByGapId[gap.id]?.trim();
      if (note) {
        lines.push('');
        lines.push(`**Student Notes:** ${note}`);
      }
      lines.push('');
    }
  }

  if (review.proposalBrief) {
    const b = review.proposalBrief;
    lines.push('## Draft Research Proposal Brief');
    lines.push('');
    lines.push(`### ${b.title}`);
    lines.push('');
    lines.push(`**Problem Statement:** ${b.problemStatement}`);
    lines.push('');
    lines.push(`**Literature Synthesis:** ${b.literatureSynthesis}`);
    lines.push('');
    lines.push(`**Proposed Methodology:** ${b.proposedMethodology}`);
    lines.push('');
    lines.push(`**Evaluation Plan:** ${b.evaluationPlan}`);
    lines.push('');
    lines.push(`**Expected Contribution:** ${b.expectedContribution}`);
    lines.push('');
  }

  lines.push('## Corpus Bibliography');
  lines.push('');
  review.papers.forEach((paper, idx) => {
    const authors = paper.authors.slice(0, 4).join(', ');
    const doiPart = paper.doi ? ` · DOI: https://doi.org/${paper.doi}` : '';
    const methodPart = paper.classification
      ? ` — _${paper.classification.methodCategory} / ${paper.classification.domainCategory}_`
      : '';
    lines.push(
      `[${idx + 1}] ${authors} (${paper.year ?? 'n.d.'}). **${paper.title}**. *${paper.venue}*.${doiPart}${methodPart}`
    );
    if (paper.classification?.limitations?.length) {
      lines.push(
        `    - Noted limitations: ${paper.classification.limitations.join('; ')}`
      );
    }
  });

  triggerDownload(
    lines.join('\n'),
    `${slugify(review.title)}-gap-brief.md`,
    'text/markdown;charset=utf-8'
  );
}

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportReviewAsCsv(review: ResearchReview): void {
  const headers = [
    'Ref',
    'Title',
    'Authors',
    'Year',
    'Venue',
    'Source',
    'Method Category',
    'Domain Category',
    'Dataset or Setting',
    'Key Finding',
    'Limitations',
    'Citations',
    'DOI',
    'URL',
    'Student Notes',
  ];

  const rows = review.papers.map((paper, idx) => [
    `[${idx + 1}]`,
    paper.title,
    paper.authors.join('; '),
    paper.year ?? '',
    paper.venue,
    paper.source,
    paper.classification?.methodCategory ?? '',
    paper.classification?.domainCategory ?? '',
    paper.classification?.datasetOrSetting ?? '',
    paper.classification?.keyFinding ?? '',
    paper.classification?.limitations?.join(' | ') ?? '',
    paper.citationCount ?? '',
    paper.doi ?? '',
    paper.url ?? '',
    paper.userNotes ?? '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(cell)).join(','))
      .join('\r\n');

  triggerDownload(
    csvContent,
    `${slugify(review.title)}-corpus.csv`,
    'text/csv;charset=utf-8'
  );
}

export function exportReviewAsBibTeX(review: ResearchReview): void {
  const bibContent = serializeBibTeX(review.papers);
  triggerDownload(
    bibContent,
    `${slugify(review.title)}-references.bib`,
    'application/x-bibtex;charset=utf-8'
  );
}

export function exportReviewAsJson(review: ResearchReview): void {
  const payload = {
    format: 'lacuna-review-v1',
    exportedAt: new Date().toISOString(),
    review,
  };
  triggerDownload(
    JSON.stringify(payload, null, 2),
    `${slugify(review.title)}.lacuna.json`,
    'application/json;charset=utf-8'
  );
}

export function parseImportedReviewJson(raw: string): ResearchReview | null {
  try {
    const parsed = JSON.parse(raw) as
      | { review?: ResearchReview }
      | ResearchReview;
    const candidate =
      'review' in parsed && parsed.review ? parsed.review : (parsed as ResearchReview);
    if (
      !candidate ||
      typeof candidate.title !== 'string' ||
      !Array.isArray(candidate.papers)
    ) {
      return null;
    }
    const now = new Date().toISOString();
    return {
      ...candidate,
      id: `review-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: candidate.createdAt || now,
      updatedAt: now,
      shortlistedGapIds: Array.isArray(candidate.shortlistedGapIds)
        ? candidate.shortlistedGapIds
        : [],
      notesByGapId:
        candidate.notesByGapId && typeof candidate.notesByGapId === 'object'
          ? candidate.notesByGapId
          : {},
    };
  } catch {
    return null;
  }
}
