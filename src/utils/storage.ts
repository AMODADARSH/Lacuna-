import type { ResearchReview } from '../types.ts';
import { SAMPLE_REVIEWS } from '../data/sampleReviews.ts';

const REVIEWS_KEY = 'lacuna_reviews_v1';
const ACTIVE_ID_KEY = 'lacuna_active_review_id_v1';

export function loadReviews(): ResearchReview[] {
  try {
    const raw = window.localStorage.getItem(REVIEWS_KEY);
    if (!raw) {
      window.localStorage.setItem(REVIEWS_KEY, JSON.stringify(SAMPLE_REVIEWS));
      return SAMPLE_REVIEWS;
    }
    const parsed = JSON.parse(raw) as ResearchReview[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return SAMPLE_REVIEWS;
    }
    // Smoothly hydrate new limitation/tension fields onto unmodified sample reviews
    return parsed.map((rev) => {
      const sampleMatch = SAMPLE_REVIEWS.find((s) => s.id === rev.id);
      if (
        sampleMatch?.analysis &&
        rev.analysis &&
        !rev.analysis.recurringLimitations &&
        !rev.analysis.tensions
      ) {
        return {
          ...rev,
          analysis: {
            ...rev.analysis,
            recurringLimitations: sampleMatch.analysis.recurringLimitations,
            tensions: sampleMatch.analysis.tensions,
          },
        };
      }
      return rev;
    });
  } catch {
    return SAMPLE_REVIEWS;
  }
}

export function saveReviews(reviews: ResearchReview[]): void {
  try {
    window.localStorage.setItem(REVIEWS_KEY, JSON.stringify(reviews));
  } catch {
    // Ignore storage quota issues gracefully
  }
}

export function loadActiveReviewId(reviews: ResearchReview[]): string {
  try {
    const stored = window.localStorage.getItem(ACTIVE_ID_KEY);
    if (stored && reviews.some((r) => r.id === stored)) {
      return stored;
    }
  } catch {
    // Ignore
  }
  return reviews[0]?.id ?? '';
}

export function saveActiveReviewId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_ID_KEY, id);
  } catch {
    // Ignore
  }
}

export function createBlankReview(
  title = 'Untitled Literature Review',
  researchQuestion = ''
): ResearchReview {
  const now = new Date().toISOString();
  return {
    id: `review-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    researchQuestion,
    createdAt: now,
    updatedAt: now,
    papers: [],
    analysis: null,
    shortlistedGapIds: [],
    notesByGapId: {},
    proposalBrief: null,
  };
}
