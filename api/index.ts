import 'dotenv/config';
import express from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { XMLParser } from 'fast-xml-parser';
import type {
  ExpandedQueryAngle,
  GapAnalysisResult,
  GapType,
  LimitationCluster,
  MatrixCell,
  MatrixCellStatus,
  Paper,
  PaperClassification,
  ProposalBrief,
  ResearchGap,
  ResearchTension,
  SourceSearchStatus,
} from '../src/types.ts';

const FREE_GEMINI_MODEL = 'gemini-4-hydrogen';
const CONTACT_EMAIL = 'lacuna-academic-tool@example.org';

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  textNodeName: '#text',
  isArray: (name) => name === 'entry' || name === 'author' || name === 'link',
});

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Add GEMINI_API_KEY in your environment variables (Vercel Project Settings > Environment Variables or local .env).'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      const isNonRetryable =
        msg.includes('API_KEY_INVALID') ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('400') ||
        msg.includes('403') ||
        msg.includes('404');
      if (isNonRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 750 * (attempt + 1)));
    }
  }
  throw lastError;
}

function reconstructOpenAlexAbstract(
  invertedIndex: Record<string, number[]> | null | undefined
): string {
  if (!invertedIndex || typeof invertedIndex !== 'object') return '';
  const words: Array<{ pos: number; word: string }> = [];
  for (const [word, positions] of Object.entries(invertedIndex)) {
    if (Array.isArray(positions)) {
      for (const pos of positions) {
        words.push({ pos, word });
      }
    }
  }
  words.sort((a, b) => a.pos - b.pos);
  return words.map((w) => w.word).join(' ').trim();
}

function stripXmlTags(input: string): string {
  return input
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeTitleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 90);
}

function normalizeDoi(doi?: string | null): string | undefined {
  if (!doi) return undefined;
  const cleaned = doi
    .replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
    .replace(/^doi:\s*/i, '')
    .replace(/[.,;)\]]+$/, '')
    .trim()
    .toLowerCase();
  return cleaned || undefined;
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 10000
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'User-Agent': `LacunaResearchGapFinder/1.1 (mailto:${CONTACT_EMAIL})`,
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

async function searchOpenAlex(
  query: string,
  yearFrom: number | null,
  limit: number
): Promise<Paper[]> {
  const params = new URLSearchParams({
    search: query,
    'per-page': String(limit),
    mailto: CONTACT_EMAIL,
  });
  if (yearFrom && yearFrom >= 1900 && yearFrom <= 2100) {
    params.set('filter', `from_publication_date:${yearFrom}-01-01`);
  }
  const res = await fetchWithTimeout(
    `https://api.openalex.org/works?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`OpenAlex HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    results?: Array<{
      id?: string;
      title?: string;
      display_name?: string;
      publication_year?: number;
      cited_by_count?: number;
      doi?: string;
      abstract_inverted_index?: Record<string, number[]> | null;
      authorships?: Array<{ author?: { display_name?: string } }>;
      primary_location?: {
        landing_page_url?: string;
        pdf_url?: string;
        source?: { display_name?: string };
      };
      best_oa_location?: { pdf_url?: string; landing_page_url?: string };
      open_access?: { oa_url?: string };
    }>;
  };

  const results = data.results || [];
  const papers: Paper[] = [];
  for (const work of results) {
    const title = (work.display_name || work.title || '').trim();
    if (!title) continue;
    const authors = (work.authorships || [])
      .map((a) => a.author?.display_name?.trim())
      .filter((name): name is string => Boolean(name))
      .slice(0, 8);
    const abstract = reconstructOpenAlexAbstract(work.abstract_inverted_index);
    const doi = normalizeDoi(work.doi);
    const oaId = (work.id || '').split('/').pop() || Math.random().toString(36).slice(2, 9);
    papers.push({
      id: `oa-${oaId}`,
      title,
      authors: authors.length > 0 ? authors : ['Unknown Author'],
      year: typeof work.publication_year === 'number' ? work.publication_year : null,
      venue: work.primary_location?.source?.display_name || 'OpenAlex Indexed Work',
      abstract,
      doi,
      url:
        work.primary_location?.landing_page_url ||
        (doi ? `https://doi.org/${doi}` : work.id),
      pdfUrl:
        work.best_oa_location?.pdf_url ||
        work.primary_location?.pdf_url ||
        work.open_access?.oa_url ||
        undefined,
      citationCount:
        typeof work.cited_by_count === 'number' ? work.cited_by_count : undefined,
      source: 'openalex',
    });
  }
  return papers;
}

async function searchArxiv(
  query: string,
  yearFrom: number | null,
  limit: number,
  isIdLookup = false
): Promise<Paper[]> {
  const cleaned = query.replace(/["']/g, '').trim();
  const params = new URLSearchParams(
    isIdLookup
      ? { id_list: cleaned }
      : {
          search_query: `all:${cleaned}`,
          start: '0',
          max_results: String(limit),
          sortBy: 'relevance',
          sortOrder: 'descending',
        }
  );
  const res = await fetchWithTimeout(
    `https://export.arxiv.org/api/query?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`arXiv HTTP ${res.status}`);
  }
  const xmlText = await res.text();
  const parsed = xmlParser.parse(xmlText) as {
    feed?: {
      entry?: Array<{
        id?: string;
        title?: string;
        summary?: string;
        published?: string;
        author?: Array<{ name?: string }>;
        link?: Array<{ '@_href'?: string; '@_title'?: string; '@_type'?: string }>;
        'arxiv:primary_category'?: { '@_term'?: string };
        'arxiv:doi'?: string | { '#text'?: string };
      }>;
    };
  };

  const entries = parsed.feed?.entry || [];
  const papers: Paper[] = [];

  for (const entry of entries) {
    const rawTitle = typeof entry.title === 'string' ? entry.title : '';
    const title = rawTitle.replace(/\s+/g, ' ').trim();
    if (!title || title.toLowerCase() === 'error') continue;

    const year = entry.published
      ? Number.parseInt(entry.published.slice(0, 4), 10)
      : null;
    if (yearFrom && year && year < yearFrom) {
      continue;
    }

    const authors = (entry.author || [])
      .map((a) => (typeof a.name === 'string' ? a.name.trim() : ''))
      .filter(Boolean)
      .slice(0, 8);

    const abstract =
      typeof entry.summary === 'string'
        ? entry.summary.replace(/\s+/g, ' ').trim()
        : '';

    const rawId = typeof entry.id === 'string' ? entry.id.trim() : '';
    const shortId =
      rawId.split('/abs/').pop()?.replace(/[^a-zA-Z0-9._-]/g, '') ||
      Math.random().toString(36).slice(2, 9);

    const pdfLink = (entry.link || []).find(
      (l) => l['@_title'] === 'pdf' || l['@_type'] === 'application/pdf'
    )?.['@_href'];

    const primaryCat = entry['arxiv:primary_category']?.['@_term'];
    const rawDoi =
      typeof entry['arxiv:doi'] === 'string'
        ? entry['arxiv:doi']
        : entry['arxiv:doi']?.['#text'];

    papers.push({
      id: `arxiv-${shortId}`,
      title,
      authors: authors.length > 0 ? authors : ['Unknown Author'],
      year: Number.isFinite(year) ? year : null,
      venue: primaryCat ? `arXiv (${primaryCat})` : 'arXiv Preprint',
      abstract,
      doi: normalizeDoi(rawDoi),
      url: rawId || undefined,
      pdfUrl: pdfLink || (rawId ? rawId.replace('/abs/', '/pdf/') + '.pdf' : undefined),
      source: 'arxiv',
    });
  }
  return papers;
}

async function searchCrossref(
  query: string,
  yearFrom: number | null,
  limit: number
): Promise<Paper[]> {
  const params = new URLSearchParams({
    query,
    rows: String(limit),
    mailto: CONTACT_EMAIL,
  });
  if (yearFrom && yearFrom >= 1900 && yearFrom <= 2100) {
    params.set('filter', `from-pub-date:${yearFrom}`);
  }
  const res = await fetchWithTimeout(
    `https://api.crossref.org/works?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`Crossref HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    message?: {
      items?: Array<{
        DOI?: string;
        URL?: string;
        title?: string[];
        abstract?: string;
        'container-title'?: string[];
        'is-referenced-by-count'?: number;
        published?: { 'date-parts'?: number[][] };
        issued?: { 'date-parts'?: number[][] };
        author?: Array<{ given?: string; family?: string; name?: string }>;
      }>;
    };
  };

  const items = data.message?.items || [];
  const papers: Paper[] = [];

  for (const item of items) {
    const title = (item.title?.[0] || '').replace(/\s+/g, ' ').trim();
    if (!title) continue;
    const year =
      item.published?.['date-parts']?.[0]?.[0] ||
      item.issued?.['date-parts']?.[0]?.[0] ||
      null;
    const authors = (item.author || [])
      .map((a) =>
        a.name ? a.name.trim() : [a.given, a.family].filter(Boolean).join(' ').trim()
      )
      .filter(Boolean)
      .slice(0, 8);
    const doi = normalizeDoi(item.DOI);
    const safeId = (doi || Math.random().toString(36).slice(2, 9)).replace(
      /[^a-zA-Z0-9._-]/g,
      '_'
    );
    papers.push({
      id: `cr-${safeId.slice(0, 48)}`,
      title,
      authors: authors.length > 0 ? authors : ['Unknown Author'],
      year: typeof year === 'number' ? year : null,
      venue: item['container-title']?.[0] || 'Crossref Indexed Publication',
      abstract: item.abstract ? stripXmlTags(item.abstract) : '',
      doi,
      url: item.URL || (doi ? `https://doi.org/${doi}` : undefined),
      citationCount:
        typeof item['is-referenced-by-count'] === 'number'
          ? item['is-referenced-by-count']
          : undefined,
      source: 'crossref',
    });
  }
  return papers;
}

async function searchEuropePmc(
  query: string,
  yearFrom: number | null,
  limit: number
): Promise<Paper[]> {
  const fullQuery =
    yearFrom && yearFrom >= 1900 && yearFrom <= 2100
      ? `${query} AND PUB_YEAR:[${yearFrom} TO 2100]`
      : query;
  const params = new URLSearchParams({
    query: fullQuery,
    format: 'json',
    resultType: 'lite',
    pageSize: String(limit),
  });
  const res = await fetchWithTimeout(
    `https://www.ebi.ac.uk/europepmc/webservices/rest/search?${params.toString()}`
  );
  if (!res.ok) {
    throw new Error(`Europe PMC HTTP ${res.status}`);
  }
  const data = (await res.json()) as {
    resultList?: {
      result?: Array<{
        id?: string;
        pmid?: string;
        pmcid?: string;
        doi?: string;
        title?: string;
        authorString?: string;
        pubYear?: string;
        journalTitle?: string;
        abstractText?: string;
        citedByCount?: number;
        fullTextUrlList?: {
          fullTextUrl?: Array<{ url?: string; documentStyle?: string }>;
        };
      }>;
    };
  };

  const results = data.resultList?.result || [];
  const papers: Paper[] = [];

  for (const item of results) {
    const title = (item.title || '').replace(/\s+/g, ' ').replace(/\.$/, '').trim();
    if (!title) continue;
    const year = item.pubYear ? Number.parseInt(item.pubYear, 10) : null;
    const authors = (item.authorString || '')
      .split(',')
      .map((s) => s.replace(/\.$/, '').trim())
      .filter(Boolean)
      .slice(0, 8);
    const doi = normalizeDoi(item.doi);
    const pdfEntry = item.fullTextUrlList?.fullTextUrl?.find(
      (u) => u.documentStyle?.toLowerCase() === 'pdf'
    );
    const htmlEntry = item.fullTextUrlList?.fullTextUrl?.[0];

    papers.push({
      id: `epmc-${item.pmcid || item.pmid || item.id || Math.random().toString(36).slice(2, 9)}`,
      title,
      authors: authors.length > 0 ? authors : ['Unknown Author'],
      year: year && Number.isFinite(year) ? year : null,
      venue: item.journalTitle || 'Europe PMC',
      abstract: item.abstractText ? stripXmlTags(item.abstractText) : '',
      doi,
      url:
        (doi ? `https://doi.org/${doi}` : undefined) ||
        htmlEntry?.url ||
        (item.pmcid ? `https://europepmc.org/article/PMC/${item.pmcid}` : undefined),
      pdfUrl: pdfEntry?.url,
      citationCount:
        typeof item.citedByCount === 'number' ? item.citedByCount : undefined,
      source: 'europepmc',
    });
  }
  return papers;
}

async function resolveDoiToPaper(doi: string): Promise<Paper | null> {
  try {
    const oaRes = await fetchWithTimeout(
      `https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}?mailto=${CONTACT_EMAIL}`
    );
    if (oaRes.ok) {
      const work = (await oaRes.json()) as {
        id?: string;
        display_name?: string;
        title?: string;
        publication_year?: number;
        cited_by_count?: number;
        doi?: string;
        abstract_inverted_index?: Record<string, number[]> | null;
        authorships?: Array<{ author?: { display_name?: string } }>;
        primary_location?: {
          landing_page_url?: string;
          pdf_url?: string;
          source?: { display_name?: string };
        };
        best_oa_location?: { pdf_url?: string };
        open_access?: { oa_url?: string };
      };
      const title = (work.display_name || work.title || '').trim();
      if (title) {
        const authors = (work.authorships || [])
          .map((a) => a.author?.display_name?.trim())
          .filter((name): name is string => Boolean(name))
          .slice(0, 8);
        return {
          id: `link-${doi.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48)}`,
          title,
          authors: authors.length > 0 ? authors : ['Unknown Author'],
          year: typeof work.publication_year === 'number' ? work.publication_year : null,
          venue: work.primary_location?.source?.display_name || 'Resolved DOI',
          abstract: reconstructOpenAlexAbstract(work.abstract_inverted_index),
          doi,
          url: work.primary_location?.landing_page_url || `https://doi.org/${doi}`,
          pdfUrl:
            work.best_oa_location?.pdf_url ||
            work.primary_location?.pdf_url ||
            work.open_access?.oa_url ||
            undefined,
          citationCount:
            typeof work.cited_by_count === 'number' ? work.cited_by_count : undefined,
          source: 'link',
        };
      }
    }
  } catch {
    // Fallback to Crossref below
  }

  try {
    const crRes = await fetchWithTimeout(
      `https://api.crossref.org/works/${encodeURIComponent(doi)}?mailto=${CONTACT_EMAIL}`
    );
    if (crRes.ok) {
      const data = (await crRes.json()) as {
        message?: {
          DOI?: string;
          URL?: string;
          title?: string[];
          abstract?: string;
          'container-title'?: string[];
          'is-referenced-by-count'?: number;
          published?: { 'date-parts'?: number[][] };
          issued?: { 'date-parts'?: number[][] };
          author?: Array<{ given?: string; family?: string; name?: string }>;
        };
      };
      const item = data.message;
      const title = (item?.title?.[0] || '').replace(/\s+/g, ' ').trim();
      if (item && title) {
        const year =
          item.published?.['date-parts']?.[0]?.[0] ||
          item.issued?.['date-parts']?.[0]?.[0] ||
          null;
        const authors = (item.author || [])
          .map((a) =>
            a.name ? a.name.trim() : [a.given, a.family].filter(Boolean).join(' ').trim()
          )
          .filter(Boolean)
          .slice(0, 8);
        return {
          id: `link-${doi.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 48)}`,
          title,
          authors: authors.length > 0 ? authors : ['Unknown Author'],
          year: typeof year === 'number' ? year : null,
          venue: item['container-title']?.[0] || 'Crossref Resolved DOI',
          abstract: item.abstract ? stripXmlTags(item.abstract) : '',
          doi,
          url: item.URL || `https://doi.org/${doi}`,
          citationCount:
            typeof item['is-referenced-by-count'] === 'number'
              ? item['is-referenced-by-count']
              : undefined,
          source: 'link',
        };
      }
    }
  } catch {
    // Unable to resolve DOI
  }

  return null;
}

async function resolveSingleReference(rawInput: string): Promise<Paper | null> {
  const input = rawInput.trim();
  if (!input) return null;

  const arxivMatch =
    input.match(/arxiv\.org\/(?:abs|pdf)\/([0-9]{4}\.[0-9]{4,5}(?:v\d+)?|[a-z-]+\/\d{7})/i) ||
    input.match(/^(?:arxiv:)?([0-9]{4}\.[0-9]{4,5}(?:v\d+)?)$/i);
  if (arxivMatch?.[1]) {
    const cleanArxivId = arxivMatch[1].replace(/\.pdf$/i, '');
    const results = await searchArxiv(cleanArxivId, null, 1, true);
    if (results[0]) {
      return { ...results[0], source: 'link' };
    }
  }

  const doiMatch = input.match(/(10\.\d{4,9}\/[-._;()/:A-Za-z0-9]+)/);
  if (doiMatch?.[1]) {
    const cleanDoi = normalizeDoi(doiMatch[1]);
    if (cleanDoi) {
      const resolved = await resolveDoiToPaper(cleanDoi);
      if (resolved) return resolved;
    }
  }

  const oaMatch = input.match(/openalex\.org\/(W\d+)/i);
  if (oaMatch?.[1]) {
    try {
      const res = await fetchWithTimeout(
        `https://api.openalex.org/works/${oaMatch[1]}?mailto=${CONTACT_EMAIL}`
      );
      if (res.ok) {
        const work = (await res.json()) as {
          id?: string;
          display_name?: string;
          publication_year?: number;
          cited_by_count?: number;
          doi?: string;
          abstract_inverted_index?: Record<string, number[]> | null;
          authorships?: Array<{ author?: { display_name?: string } }>;
          primary_location?: {
            landing_page_url?: string;
            pdf_url?: string;
            source?: { display_name?: string };
          };
        };
        if (work.display_name) {
          return {
            id: `link-${oaMatch[1]}`,
            title: work.display_name.trim(),
            authors:
              (work.authorships || [])
                .map((a) => a.author?.display_name?.trim())
                .filter((n): n is string => Boolean(n))
                .slice(0, 8) || ['Unknown Author'],
            year: typeof work.publication_year === 'number' ? work.publication_year : null,
            venue: work.primary_location?.source?.display_name || 'OpenAlex Work',
            abstract: reconstructOpenAlexAbstract(work.abstract_inverted_index),
            doi: normalizeDoi(work.doi),
            url: work.primary_location?.landing_page_url || input,
            pdfUrl: work.primary_location?.pdf_url || undefined,
            citationCount: work.cited_by_count,
            source: 'link',
          };
        }
      }
    } catch {
      // Fall through
    }
  }

  if (!/^https?:\/\//i.test(input) && input.length >= 12) {
    try {
      const hits = await searchOpenAlex(input, null, 1);
      if (hits[0]) {
        return { ...hits[0], source: 'link' };
      }
    } catch {
      // Fall back to Crossref and arXiv if OpenAlex is rate-limited
    }
    try {
      const crHits = await searchCrossref(input, null, 1);
      if (crHits[0]) {
        return { ...crHits[0], source: 'link' };
      }
    } catch {
      // Fall back to arXiv below
    }
    try {
      const axHits = await searchArxiv(input, null, 1);
      if (axHits[0]) {
        return { ...axHits[0], source: 'link' };
      }
    } catch {
      // Unable to resolve title
    }
  }

  return null;
}

function deduplicatePapers(papers: Paper[]): Paper[] {
  const byKey = new Map<string, Paper>();

  const scorePaper = (p: Paper): number => {
    let score = 0;
    if (p.abstract && p.abstract.length > 80) score += 4;
    if (p.pdfUrl) score += 2;
    if (typeof p.citationCount === 'number') score += 2;
    if (p.doi) score += 1;
    if (p.source === 'openalex') score += 1;
    return score;
  };

  for (const paper of papers) {
    const doiKey = paper.doi ? `doi:${paper.doi}` : '';
    const titleKey = `title:${normalizeTitleKey(paper.title)}`;
    const existing =
      (doiKey && byKey.get(doiKey)) || byKey.get(titleKey) || undefined;

    if (!existing) {
      if (doiKey) byKey.set(doiKey, paper);
      byKey.set(titleKey, paper);
    } else if (scorePaper(paper) > scorePaper(existing)) {
      const merged: Paper = {
        ...existing,
        ...paper,
        abstract: paper.abstract || existing.abstract,
        pdfUrl: paper.pdfUrl || existing.pdfUrl,
        citationCount: paper.citationCount ?? existing.citationCount,
      };
      if (doiKey) byKey.set(doiKey, merged);
      byKey.set(titleKey, merged);
    }
  }

  const seen = new Set<string>();
  const unique: Paper[] = [];
  for (const paper of byKey.values()) {
    if (!seen.has(paper.id)) {
      seen.add(paper.id);
      unique.push(paper);
    }
  }
  return unique;
}

function normalizeGapType(raw: string): GapType {
  const allowed: GapType[] = [
    'Methodological Transfer',
    'Under-Evaluated Domain',
    'Unresolved Limitation',
    'Cross-Setting Generalization',
  ];
  const matched = allowed.find(
    (g) => g.toLowerCase() === String(raw || '').toLowerCase()
  );
  return matched || 'Under-Evaluated Domain';
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('GEMINI_API_KEY')) {
    return { status: 500, message: raw };
  }
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message:
        'Gemini API key was rejected. Please verify your GEMINI_API_KEY environment variable.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Free-tier rate limit reached momentarily. Please wait a few seconds and try again.',
    };
  }
  return {
    status: 500,
    message: `Analysis request failed: ${raw.slice(0, 220)}`,
  };
}

export function createApiApp(): express.Express {
  const app = express();
  app.use(express.json({ limit: '25mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'lacuna' });
  });

  // 1. Free Multi-Source Academic Search (OpenAlex + arXiv + Crossref + Europe PMC)
  app.get('/api/papers/search', async (req, res) => {
    try {
      const q = String(req.query.q || '').trim();
      if (!q || q.length < 2) {
        return res
          .status(400)
          .json({ error: 'Please enter a search topic of at least 2 characters.' });
      }

      const rawSources = String(
        req.query.sources || 'openalex,arxiv,crossref,europepmc'
      )
        .split(',')
        .map((s) => s.trim().toLowerCase());
      const useOpenAlex = rawSources.includes('openalex');
      const useArxiv = rawSources.includes('arxiv');
      const useCrossref = rawSources.includes('crossref');
      const useEuropePmc = rawSources.includes('europepmc');

      const yearParam = req.query.yearFrom ? Number(req.query.yearFrom) : null;
      const yearFrom =
        yearParam && Number.isFinite(yearParam) ? Math.floor(yearParam) : null;
      const limitParam = req.query.limit ? Number(req.query.limit) : 12;
      const limit = Math.min(Math.max(Number.isFinite(limitParam) ? limitParam : 12, 3), 20);

      const sourceStatus: SourceSearchStatus = {
        openalex: useOpenAlex ? 'ok' : 'skipped',
        arxiv: useArxiv ? 'ok' : 'skipped',
        crossref: useCrossref ? 'ok' : 'skipped',
        europepmc: useEuropePmc ? 'ok' : 'skipped',
      };

      const tasks: Array<Promise<{ source: keyof SourceSearchStatus; items: Paper[] }>> = [];

      if (useOpenAlex) {
        tasks.push(
          searchOpenAlex(q, yearFrom, limit)
            .then((items) => ({ source: 'openalex' as const, items }))
            .catch(() => {
              sourceStatus.openalex = 'error';
              return { source: 'openalex' as const, items: [] };
            })
        );
      }
      if (useArxiv) {
        tasks.push(
          searchArxiv(q, yearFrom, Math.min(limit, 12))
            .then((items) => ({ source: 'arxiv' as const, items }))
            .catch(() => {
              sourceStatus.arxiv = 'error';
              return { source: 'arxiv' as const, items: [] };
            })
        );
      }
      if (useCrossref) {
        tasks.push(
          searchCrossref(q, yearFrom, Math.min(limit, 10))
            .then((items) => ({ source: 'crossref' as const, items }))
            .catch(() => {
              sourceStatus.crossref = 'error';
              return { source: 'crossref' as const, items: [] };
            })
        );
      }
      if (useEuropePmc) {
        tasks.push(
          searchEuropePmc(q, yearFrom, Math.min(limit, 10))
            .then((items) => ({ source: 'europepmc' as const, items }))
            .catch(() => {
              sourceStatus.europepmc = 'error';
              return { source: 'europepmc' as const, items: [] };
            })
        );
      }

      const settled = await Promise.all(tasks);
      const combined = settled.flatMap((entry) => entry.items);
      const deduped = deduplicatePapers(combined);

      return res.json({
        papers: deduped,
        sourceStatus,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Search failed.';
      return res.status(500).json({ error: message });
    }
  });

  // 2. Smart Keyword Expansion
  app.post('/api/papers/expand-query', async (req, res) => {
    try {
      const { topic } = req.body as { topic?: string };
      const cleaned = (topic || '').trim();
      if (cleaned.length < 3) {
        return res
          .status(400)
          .json({ error: 'Enter a topic or research question to expand search angles.' });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: FREE_GEMINI_MODEL,
          contents: `Student research interest: "${cleaned}"

Generate 4 complementary, concise scholarly search queries (3–6 keywords each) that avoid keyword blind spots across academic search engines (OpenAlex, arXiv, Crossref, Europe PMC):
1. Core Canonical Terms (standard academic phrasing)
2. Methodological Angle (models, algorithms, or study designs)
3. Adjacent Terminology / Synonyms (how neighboring subfields phrase this problem)
4. Limitations & Benchmarks Angle (datasets, failure modes, or evaluation gaps)`,
          config: {
            systemInstruction:
              'You are an academic research librarian helping students escape narrow keyword bubbles. Return clean, search-engine-ready keyword queries with no boolean syntax clutter.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                angles: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      label: {
                        type: Type.STRING,
                        description: 'Short 2-3 word angle name.',
                      },
                      query: {
                        type: Type.STRING,
                        description: 'Clean 3-6 word academic search query.',
                      },
                      rationale: {
                        type: Type.STRING,
                        description: 'One-sentence explanation of what blind spot this query catches.',
                      },
                    },
                    required: ['label', 'query', 'rationale'],
                  },
                },
              },
              required: ['angles'],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        angles?: ExpandedQueryAngle[];
      };
      return res.json({
        angles: (parsed.angles || []).slice(0, 4),
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Bulk DOI / arXiv URL / OpenAlex Link / Title Bookmark Resolver
  app.post('/api/papers/resolve', async (req, res) => {
    try {
      const { items } = req.body as { items?: string[] };
      if (!Array.isArray(items) || items.length === 0) {
        return res
          .status(400)
          .json({ error: 'Provide at least one DOI, arXiv URL, or paper title.' });
      }

      const uniqueInputs = Array.from(
        new Set(items.map((s) => String(s || '').trim()).filter(Boolean))
      ).slice(0, 15);

      const resolvedPapers: Paper[] = [];
      const unresolved: Array<{ input: string; reason: string }> = [];

      const settled = await Promise.all(
        uniqueInputs.map(async (input) => {
          try {
            const paper = await resolveSingleReference(input);
            return { input, paper };
          } catch {
            return { input, paper: null };
          }
        })
      );

      for (const entry of settled) {
        if (entry.paper) {
          resolvedPapers.push(entry.paper);
        } else {
          unresolved.push({
            input: entry.input,
            reason: 'Could not resolve via OpenAlex, arXiv, or Crossref.',
          });
        }
      }

      return res.json({
        papers: deduplicatePapers(resolvedPapers),
        unresolved,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Resolution failed.';
      return res.status(500).json({ error: message });
    }
  });

  // 4. Local PDF Extraction via Free-Tier Gemini Multimodal
  app.post('/api/analyze/pdf', async (req, res) => {
    try {
      const { fileName, pdfBase64 } = req.body as {
        fileName?: string;
        pdfBase64?: string;
      };
      if (!pdfBase64 || typeof pdfBase64 !== 'string') {
        return res.status(400).json({ error: 'No PDF payload provided.' });
      }
      if (pdfBase64.length > 22 * 1024 * 1024) {
        return res
          .status(413)
          .json({ error: 'PDF is too large. Please upload a smaller or compressed PDF.' });
      }

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: FREE_GEMINI_MODEL,
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType: 'application/pdf',
                  data: pdfBase64,
                },
              },
              {
                text: `Extract structured scholarly metadata and research-gap signals from this academic PDF (original filename: ${fileName || 'paper.pdf'}). Be factual and grounded strictly in the document text. Do not invent authors, datasets, or limitations that are not supported by the PDF.`,
              },
            ],
          },
          config: {
            systemInstruction:
              'You are an academic literature extraction assistant. Return accurate structured JSON metadata, core method, application domain/dataset, primary finding, and author-stated limitations from the uploaded PDF.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                authors: { type: Type.ARRAY, items: { type: Type.STRING } },
                year: {
                  type: Type.INTEGER,
                  description: '4-digit publication year, or 0 if unknown.',
                },
                venue: {
                  type: Type.STRING,
                  description: 'Journal, conference, or preprint server name.',
                },
                abstract: {
                  type: Type.STRING,
                  description: 'Faithful 2-4 sentence abstract/summary of the paper.',
                },
                doi: { type: Type.STRING },
                methodCategory: {
                  type: Type.STRING,
                  description: 'Concise 2-4 word research method/approach label.',
                },
                domainCategory: {
                  type: Type.STRING,
                  description: 'Concise 2-4 word target domain/setting label.',
                },
                datasetOrSetting: {
                  type: Type.STRING,
                  description: 'Specific datasets, corpora, or experimental setting.',
                },
                keyFinding: {
                  type: Type.STRING,
                  description: 'Single-sentence main result or contribution.',
                },
                limitations: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2-4 specific limitations or future-work gaps noted in the paper.',
                },
              },
              required: [
                'title',
                'authors',
                'year',
                'venue',
                'abstract',
                'methodCategory',
                'domainCategory',
                'datasetOrSetting',
                'keyFinding',
                'limitations',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        title?: string;
        authors?: string[];
        year?: number;
        venue?: string;
        abstract?: string;
        doi?: string;
        methodCategory?: string;
        domainCategory?: string;
        datasetOrSetting?: string;
        keyFinding?: string;
        limitations?: string[];
      };

      const paper: Paper = {
        id: `pdf-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        title: (parsed.title || fileName || 'Untitled PDF Paper').trim(),
        authors:
          Array.isArray(parsed.authors) && parsed.authors.length > 0
            ? parsed.authors.slice(0, 8)
            : ['Unknown Author'],
        year:
          typeof parsed.year === 'number' && parsed.year >= 1900 && parsed.year <= 2100
            ? parsed.year
            : null,
        venue: (parsed.venue || 'Uploaded PDF').trim(),
        abstract: (parsed.abstract || '').trim(),
        doi: normalizeDoi(parsed.doi),
        source: 'pdf',
        classification: {
          methodCategory: (parsed.methodCategory || 'Empirical Study').trim(),
          domainCategory: (parsed.domainCategory || 'General Domain').trim(),
          datasetOrSetting: (parsed.datasetOrSetting || 'Not specified').trim(),
          keyFinding: (parsed.keyFinding || '').trim(),
          limitations: Array.isArray(parsed.limitations)
            ? parsed.limitations.filter(Boolean).slice(0, 5)
            : [],
        },
      };

      return res.json({ paper });
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 5. Corpus Pattern Classification, Coverage Matrix, Limitation Clusters, Tensions & Ranked Gaps
  app.post('/api/analyze/gaps', async (req, res) => {
    try {
      const { reviewTitle, researchQuestion, papers } = req.body as {
        reviewTitle?: string;
        researchQuestion?: string;
        papers?: Paper[];
      };

      if (!Array.isArray(papers) || papers.length < 2) {
        return res.status(400).json({
          error:
            'Add at least 2 papers to your review before running pattern classification and gap detection.',
        });
      }

      const workingPapers = papers.slice(0, 40);
      const validIds = new Set(workingPapers.map((p) => p.id));

      const corpusDigest = workingPapers
        .map((p, idx) => {
          const authorsStr = p.authors.slice(0, 3).join(', ');
          const abstractText = p.abstract
            ? p.abstract.slice(0, 900)
            : 'No abstract available; rely on title and venue carefully.';
          const existingHints = p.classification?.limitations?.length
            ? `\nPreviously extracted limitations: ${p.classification.limitations.join('; ')}`
            : '';
          const userNote = p.userNotes ? `\nStudent notes: ${p.userNotes}` : '';
          return `[Ref ${idx + 1} | ID: ${p.id}]
Title: ${p.title}
Authors: ${authorsStr} (${p.year ?? 'n.d.'}) · Venue: ${p.venue}
Abstract: ${abstractText}${existingHints}${userNote}`;
        })
        .join('\n\n---\n\n');

      const prompt = `Review Topic: ${reviewTitle || 'Literature Review'}
Student Guiding Question: ${researchQuestion || 'Identify under-explored intersections, methodological blind spots, recurring limitations, and cross-paper tensions.'}

Analyze the ${workingPapers.length} papers below.

Tasks:
1. Define 4 to 6 clean, mutually distinct **Method / Approach** categories (2–4 words each) that accurately group how these papers solve problems.
2. Define 4 to 6 clean, mutually distinct **Domain / Dataset / Evaluation Setting** categories (2–4 words each) that capture where/how those methods are applied.
3. Classify EVERY SINGLE paper (using its exact ID) into exactly one Method category (from your methods list) and one Domain category (from your domains list), along with its specific dataset/setting, 1-sentence key finding, and 1–3 concrete limitations grounded in the paper.
4. Evaluate sparse or empty Method × Domain cells in the matrix: mark cells that represent genuinely promising, under-studied research intersections as "gap_opportunity" with a concise 1-sentence note; mark cells that would be nonsensical or out-of-scope combinations as "not_applicable".
5. Synthesize 3 to 4 **Recurring Limitation Clusters** — structural weaknesses or bottlenecks repeatedly flagged across 2 or more papers, citing their exact paper IDs.
6. Identify 2 to 3 **Cross-Paper Tensions / Trade-Offs** — places where findings, assumptions, or methodological trade-offs pull in opposite directions across papers, citing exact paper IDs.
7. Synthesize 4 to 6 ranked **Research Gap Proposals** ordered from strongest corpus evidence to weakest. Every gap MUST cite at least 2 exact paper IDs from the provided corpus, explain what existing work covers vs. what is missing, state an evidence basis grounded in real counts (e.g., "0 papers at this intersection · Limitation cited across 3 papers" — never invented numeric scores or percentages), and propose a concrete starter research question.

CORPUS:
${corpusDigest}`;

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: FREE_GEMINI_MODEL,
          contents: prompt,
          config: {
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.HIGH,
            },
            systemInstruction:
              'You are a rigorous academic research methodologist helping students uncover genuine literature gaps. Ground every classification, limitation, tension, and citation strictly in the supplied corpus. Never fabricate citations, paper IDs, or arbitrary novelty percentage scores.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                synthesisSummary: {
                  type: Type.STRING,
                  description:
                    '2-3 sentence editorial synthesis describing where the corpus concentrates and where the sharpest structural gaps appear.',
                },
                methods: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '4 to 6 concise, normalized method/approach category labels.',
                },
                domains: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description:
                    '4 to 6 concise, normalized application domain/dataset/setting labels.',
                },
                paperClassifications: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      paperId: { type: Type.STRING },
                      methodCategory: { type: Type.STRING },
                      domainCategory: { type: Type.STRING },
                      datasetOrSetting: { type: Type.STRING },
                      keyFinding: { type: Type.STRING },
                      limitations: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: [
                      'paperId',
                      'methodCategory',
                      'domainCategory',
                      'datasetOrSetting',
                      'keyFinding',
                      'limitations',
                    ],
                  },
                },
                matrixAnnotations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      method: { type: Type.STRING },
                      domain: { type: Type.STRING },
                      status: {
                        type: Type.STRING,
                        description:
                          'One of: covered, sparse, gap_opportunity, not_applicable',
                      },
                      cellNote: { type: Type.STRING },
                    },
                    required: ['method', 'domain', 'status', 'cellNote'],
                  },
                },
                recurringLimitations: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      theme: { type: Type.STRING },
                      summary: { type: Type.STRING },
                      citedPaperIds: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['theme', 'summary', 'citedPaperIds'],
                  },
                },
                tensions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      topic: { type: Type.STRING },
                      sideA: { type: Type.STRING },
                      sideB: { type: Type.STRING },
                      implication: { type: Type.STRING },
                      citedPaperIds: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                    },
                    required: ['topic', 'sideA', 'sideB', 'implication', 'citedPaperIds'],
                  },
                },
                gaps: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      rank: { type: Type.INTEGER },
                      title: { type: Type.STRING },
                      gapType: {
                        type: Type.STRING,
                        description:
                          'One of: Methodological Transfer, Under-Evaluated Domain, Unresolved Limitation, Cross-Setting Generalization',
                      },
                      existingCoverageSummary: { type: Type.STRING },
                      missingPiece: { type: Type.STRING },
                      rationale: { type: Type.STRING },
                      suggestedQuestion: { type: Type.STRING },
                      citedPaperIds: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      targetMethod: { type: Type.STRING },
                      targetDomain: { type: Type.STRING },
                      evidenceBasis: { type: Type.STRING },
                    },
                    required: [
                      'rank',
                      'title',
                      'gapType',
                      'existingCoverageSummary',
                      'missingPiece',
                      'rationale',
                      'suggestedQuestion',
                      'citedPaperIds',
                      'targetMethod',
                      'targetDomain',
                      'evidenceBasis',
                    ],
                  },
                },
              },
              required: [
                'synthesisSummary',
                'methods',
                'domains',
                'paperClassifications',
                'matrixAnnotations',
                'recurringLimitations',
                'tensions',
                'gaps',
              ],
            },
          },
        })
      );

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText) as {
        synthesisSummary: string;
        methods: string[];
        domains: string[];
        paperClassifications: Array<{
          paperId: string;
          methodCategory: string;
          domainCategory: string;
          datasetOrSetting: string;
          keyFinding: string;
          limitations: string[];
        }>;
        matrixAnnotations: Array<{
          method: string;
          domain: string;
          status: string;
          cellNote: string;
        }>;
        recurringLimitations?: Array<{
          theme: string;
          summary: string;
          citedPaperIds: string[];
        }>;
        tensions?: Array<{
          topic: string;
          sideA: string;
          sideB: string;
          implication: string;
          citedPaperIds: string[];
        }>;
        gaps: Array<{
          rank: number;
          title: string;
          gapType: string;
          existingCoverageSummary: string;
          missingPiece: string;
          rationale: string;
          suggestedQuestion: string;
          citedPaperIds: string[];
          targetMethod: string;
          targetDomain: string;
          evidenceBasis: string;
        }>;
      };

      const methods = Array.from(
        new Set((parsed.methods || []).map((m) => m.trim()).filter(Boolean))
      ).slice(0, 7);
      const domains = Array.from(
        new Set((parsed.domains || []).map((d) => d.trim()).filter(Boolean))
      ).slice(0, 7);

      if (methods.length === 0) methods.push('Primary Method');
      if (domains.length === 0) domains.push('Target Domain');

      const matchAxis = (candidate: string, axis: string[]): string => {
        const lower = (candidate || '').trim().toLowerCase();
        const exact = axis.find((item) => item.toLowerCase() === lower);
        if (exact) return exact;
        const partial = axis.find(
          (item) =>
            item.toLowerCase().includes(lower) || lower.includes(item.toLowerCase())
        );
        return partial || axis[0];
      };

      const classificationsById: Record<string, PaperClassification> = {};
      for (const item of parsed.paperClassifications || []) {
        if (!validIds.has(item.paperId)) continue;
        classificationsById[item.paperId] = {
          methodCategory: matchAxis(item.methodCategory, methods),
          domainCategory: matchAxis(item.domainCategory, domains),
          datasetOrSetting: (item.datasetOrSetting || 'Not specified').trim(),
          keyFinding: (item.keyFinding || '').trim(),
          limitations: Array.isArray(item.limitations)
            ? item.limitations.map((l) => l.trim()).filter(Boolean).slice(0, 4)
            : [],
        };
      }

      for (const paper of workingPapers) {
        if (!classificationsById[paper.id]) {
          classificationsById[paper.id] = {
            methodCategory: methods[0],
            domainCategory: domains[0],
            datasetOrSetting: paper.venue || 'Not specified',
            keyFinding: paper.abstract
              ? paper.abstract.slice(0, 180)
              : 'Classified from title and bibliographic metadata.',
            limitations: [],
          };
        }
      }

      const annotationMap = new Map<
        string,
        { status: MatrixCellStatus; cellNote: string }
      >();
      for (const ann of parsed.matrixAnnotations || []) {
        const m = matchAxis(ann.method, methods);
        const d = matchAxis(ann.domain, domains);
        const rawStatus = (ann.status || '').toLowerCase();
        const status: MatrixCellStatus =
          rawStatus === 'gap_opportunity' ||
          rawStatus === 'not_applicable' ||
          rawStatus === 'sparse' ||
          rawStatus === 'covered'
            ? rawStatus
            : 'gap_opportunity';
        annotationMap.set(`${m}|||${d}`, {
          status,
          cellNote: (ann.cellNote || '').trim(),
        });
      }

      const matrixCells: MatrixCell[] = [];
      for (const method of methods) {
        for (const domain of domains) {
          const matchingIds = workingPapers
            .filter(
              (p) =>
                classificationsById[p.id]?.methodCategory === method &&
                classificationsById[p.id]?.domainCategory === domain
            )
            .map((p) => p.id);

          const ann = annotationMap.get(`${method}|||${domain}`);
          let status: MatrixCellStatus;
          if (matchingIds.length >= 2) {
            status = 'covered';
          } else if (matchingIds.length === 1) {
            status = ann?.status === 'gap_opportunity' ? 'gap_opportunity' : 'sparse';
          } else {
            status =
              ann?.status === 'not_applicable' ? 'not_applicable' : 'gap_opportunity';
          }

          const cellNote =
            ann?.cellNote ||
            (matchingIds.length === 0
              ? `No papers in this review currently test ${method} in ${domain}.`
              : matchingIds.length === 1
                ? `Only 1 paper explores ${method} for ${domain}; broader validation remains thin.`
                : `${matchingIds.length} papers cover ${method} within ${domain}.`);

          matrixCells.push({
            method,
            domain,
            paperIds: matchingIds,
            status,
            cellNote,
          });
        }
      }

      const recurringLimitations: LimitationCluster[] = (
        parsed.recurringLimitations || []
      )
        .slice(0, 5)
        .map((lim, idx) => {
          const verified = Array.from(
            new Set((lim.citedPaperIds || []).filter((id) => validIds.has(id)))
          );
          return {
            id: `lim-${idx + 1}-${Date.now().toString(36)}`,
            theme: (lim.theme || `Recurring Limitation ${idx + 1}`).trim(),
            summary: (lim.summary || '').trim(),
            citedPaperIds:
              verified.length > 0
                ? verified
                : workingPapers.slice(0, Math.min(2, workingPapers.length)).map((p) => p.id),
          };
        });

      const tensions: ResearchTension[] = (parsed.tensions || [])
        .slice(0, 4)
        .map((t, idx) => {
          const verified = Array.from(
            new Set((t.citedPaperIds || []).filter((id) => validIds.has(id)))
          );
          return {
            id: `ten-${idx + 1}-${Date.now().toString(36)}`,
            topic: (t.topic || `Methodological Tension ${idx + 1}`).trim(),
            sideA: (t.sideA || '').trim(),
            sideB: (t.sideB || '').trim(),
            implication: (t.implication || '').trim(),
            citedPaperIds:
              verified.length > 0
                ? verified
                : workingPapers.slice(0, Math.min(2, workingPapers.length)).map((p) => p.id),
          };
        });

      const gaps: ResearchGap[] = (parsed.gaps || []).slice(0, 6).map((g, idx) => {
        const verifiedCitations = Array.from(
          new Set((g.citedPaperIds || []).filter((id) => validIds.has(id)))
        );
        const fallbackCitations =
          verifiedCitations.length > 0
            ? verifiedCitations
            : workingPapers.slice(0, Math.min(2, workingPapers.length)).map((p) => p.id);

        const targetMethod = matchAxis(g.targetMethod, methods);
        const targetDomain = matchAxis(g.targetDomain, domains);

        return {
          id: `gap-${idx + 1}-${Date.now().toString(36)}`,
          rank: idx + 1,
          title: (g.title || `Research Gap ${idx + 1}`).trim(),
          gapType: normalizeGapType(g.gapType),
          existingCoverageSummary: (g.existingCoverageSummary || '').trim(),
          missingPiece: (g.missingPiece || '').trim(),
          rationale: (g.rationale || '').trim(),
          suggestedQuestion: (g.suggestedQuestion || '').trim(),
          citedPaperIds: fallbackCitations,
          targetMethod,
          targetDomain,
          evidenceBasis:
            (g.evidenceBasis || '').trim() ||
            `Grounded in ${fallbackCitations.length} cited papers in this review`,
        };
      });

      const analysis: GapAnalysisResult = {
        generatedAt: new Date().toISOString(),
        corpusPaperIds: workingPapers.map((p) => p.id),
        methods,
        domains,
        matrixCells,
        gaps,
        recurringLimitations,
        tensions,
        synthesisSummary: (parsed.synthesisSummary || '').trim(),
      };

      return res.json({
        analysis,
        classificationsById,
      });
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 6. Citation-Grounded Thesis Proposal / Pitch Generator
  app.post('/api/analyze/brief', async (req, res) => {
    try {
      const { reviewTitle, researchQuestion, gaps, papers, notesByGapId } = req.body as {
        reviewTitle?: string;
        researchQuestion?: string;
        gaps?: ResearchGap[];
        papers?: Paper[];
        notesByGapId?: Record<string, string>;
      };

      if (!Array.isArray(gaps) || gaps.length === 0) {
        return res
          .status(400)
          .json({ error: 'Select or shortlist at least one research gap first.' });
      }

      const paperList = Array.isArray(papers) ? papers : [];
      const refMap = new Map<string, number>();
      paperList.forEach((p, idx) => refMap.set(p.id, idx + 1));

      const papersDigest = paperList
        .map(
          (p, idx) =>
            `[${idx + 1}] ${p.authors.slice(0, 2).join(', ')} (${p.year ?? 'n.d.'}) — "${p.title}". Method: ${p.classification?.methodCategory || 'N/A'}, Domain: ${p.classification?.domainCategory || 'N/A'}. Key finding: ${p.classification?.keyFinding || p.abstract.slice(0, 220)}. Limitations: ${(p.classification?.limitations || []).join('; ')}`
        )
        .join('\n');

      const gapsDigest = gaps
        .map((g) => {
          const cites = g.citedPaperIds
            .map((id) => refMap.get(id))
            .filter((n): n is number => typeof n === 'number')
            .map((n) => `[${n}]`)
            .join(', ');
          const studentNote = notesByGapId?.[g.id]?.trim();
          return `Gap: ${g.title} (${g.gapType})
Intersection: ${g.targetMethod} × ${g.targetDomain}
Missing: ${g.missingPiece}
Suggested Question: ${g.suggestedQuestion}
Citations: ${cites}${studentNote ? `\nStudent Note: ${studentNote}` : ''}`;
        })
        .join('\n\n');

      const ai = getGeminiClient();
      const response = await withRetry(() =>
        ai.models.generateContent({
          model: FREE_GEMINI_MODEL,
          contents: `Review Area: ${reviewTitle || 'Academic Literature Review'}
Guiding Question: ${researchQuestion || 'Not specified'}

Selected Research Gap(s) to target:
${gapsDigest}

Reference Corpus (cite ONLY using bracketed numbers like [1], [2] matching this list):
${papersDigest}

Draft a rigorous, student-ready 1-page research proposal brief grounded strictly in the cited papers above. Include inline bracketed citations like [1], [2] in the Problem Statement and Literature Synthesis. Keep prose crisp, scholarly, and directly usable for a thesis pitch or advisor meeting.`,
          config: {
            systemInstruction:
              'You are an academic thesis advisor helping a student turn verified literature gaps into a concise, defensible research proposal. Cite only the provided reference numbers [n] and never invent external statistics or papers.',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                problemStatement: { type: Type.STRING },
                literatureSynthesis: { type: Type.STRING },
                proposedMethodology: { type: Type.STRING },
                evaluationPlan: { type: Type.STRING },
                expectedContribution: { type: Type.STRING },
              },
              required: [
                'title',
                'problemStatement',
                'literatureSynthesis',
                'proposedMethodology',
                'evaluationPlan',
                'expectedContribution',
              ],
            },
          },
        })
      );

      const parsed = JSON.parse((response.text ?? '{}').trim()) as Omit<
        ProposalBrief,
        'generatedAt' | 'gapIds'
      >;

      const brief: ProposalBrief = {
        generatedAt: new Date().toISOString(),
        gapIds: gaps.map((g) => g.id),
        title: (parsed.title || `${reviewTitle || 'Research'} Proposal Brief`).trim(),
        problemStatement: (parsed.problemStatement || '').trim(),
        literatureSynthesis: (parsed.literatureSynthesis || '').trim(),
        proposedMethodology: (parsed.proposedMethodology || '').trim(),
        evaluationPlan: (parsed.evaluationPlan || '').trim(),
        expectedContribution: (parsed.expectedContribution || '').trim(),
      };

      return res.json({ brief });
    } catch (err) {
      const formatted = formatGeminiError(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  return app;
}

const app = createApiApp();
export default app;
