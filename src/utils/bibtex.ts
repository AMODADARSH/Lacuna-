import type { Paper } from '../types.ts';

function stripBraces(raw: string): string {
  return raw
    .replace(/^[\s"{]+|[\s"},]+$/g, '')
    .replace(/[{}]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseBibFields(body: string): Record<string, string> {
  const fields: Record<string, string> = {};
  let i = 0;
  const len = body.length;

  while (i < len) {
    // Skip whitespace and commas
    while (i < len && /[\s,]/.test(body[i])) i++;
    if (i >= len) break;

    // Read key
    const keyStart = i;
    while (i < len && /[a-zA-Z0-9_-]/.test(body[i])) i++;
    const key = body.slice(keyStart, i).toLowerCase().trim();
    if (!key) {
      i++;
      continue;
    }

    while (i < len && /\s/.test(body[i])) i++;
    if (body[i] !== '=') {
      while (i < len && body[i] !== ',') i++;
      continue;
    }
    i++; // skip '='
    while (i < len && /\s/.test(body[i])) i++;

    let value = '';
    if (body[i] === '{') {
      let depth = 0;
      const valStart = i + 1;
      while (i < len) {
        if (body[i] === '{') depth++;
        else if (body[i] === '}') {
          depth--;
          if (depth === 0) {
            value = body.slice(valStart, i);
            i++;
            break;
          }
        }
        i++;
      }
    } else if (body[i] === '"') {
      i++;
      const valStart = i;
      while (i < len) {
        if (body[i] === '"' && body[i - 1] !== '\\') {
          value = body.slice(valStart, i);
          i++;
          break;
        }
        i++;
      }
    } else {
      const valStart = i;
      while (i < len && body[i] !== ',' && body[i] !== '\n') i++;
      value = body.slice(valStart, i);
    }

    fields[key] = stripBraces(value);
  }

  return fields;
}

export function parseBibTeX(input: string): Paper[] {
  const papers: Paper[] = [];
  const entryRegex = /@\w+\s*\{/g;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(input)) !== null) {
    const startIdx = match.index + match[0].length;
    let depth = 1;
    let i = startIdx;
    while (i < input.length && depth > 0) {
      if (input[i] === '{') depth++;
      else if (input[i] === '}') depth--;
      i++;
    }
    const content = input.slice(startIdx, i - 1);
    const firstComma = content.indexOf(',');
    if (firstComma === -1) continue;

    const citeKey = content.slice(0, firstComma).trim();
    const fields = parseBibFields(content.slice(firstComma + 1));

    const title = fields.title || '';
    if (!title) continue;

    const authors = fields.author
      ? fields.author
          .split(/\s+and\s+/i)
          .map((a) => {
            const parts = a.split(',').map((s) => s.trim());
            if (parts.length === 2) return `${parts[1]} ${parts[0]}`.trim();
            return a.trim();
          })
          .filter(Boolean)
          .slice(0, 8)
      : ['Unknown Author'];

    const parsedYear = fields.year ? Number.parseInt(fields.year, 10) : null;
    const year =
      parsedYear && Number.isFinite(parsedYear) && parsedYear >= 1900 && parsedYear <= 2100
        ? parsedYear
        : null;

    const venue =
      fields.journal ||
      fields.booktitle ||
      fields.publisher ||
      fields.archiveprefix ||
      'BibTeX Import';

    const doi = fields.doi
      ? fields.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '').trim()
      : undefined;

    papers.push({
      id: `bib-${citeKey.replace(/[^a-zA-Z0-9_-]/g, '') || Math.random().toString(36).slice(2, 8)}-${Date.now().toString(36).slice(-4)}`,
      title,
      authors,
      year,
      venue,
      abstract: fields.abstract || fields.note || '',
      doi,
      url: fields.url || (doi ? `https://doi.org/${doi}` : undefined),
      source: 'bibtex',
    });
  }

  return papers;
}

export function serializeBibTeX(papers: Paper[]): string {
  return papers
    .map((paper, idx) => {
      const firstAuthor = (paper.authors[0] || 'author')
        .split(/\s+/)
        .pop()
        ?.replace(/[^a-zA-Z]/g, '')
        .toLowerCase();
      const citeKey = `${firstAuthor || 'ref'}${paper.year || 'nd'}_${idx + 1}`;
      const lines = [
        `@article{${citeKey},`,
        `  title = {${paper.title}},`,
        `  author = {${paper.authors.join(' and ')}},`,
      ];
      if (paper.year) lines.push(`  year = {${paper.year}},`);
      if (paper.venue) lines.push(`  journal = {${paper.venue}},`);
      if (paper.doi) lines.push(`  doi = {${paper.doi}},`);
      if (paper.url) lines.push(`  url = {${paper.url}},`);
      if (paper.abstract) {
        lines.push(`  abstract = {${paper.abstract.replace(/[{}]/g, '')}},`);
      }
      lines.push('}');
      return lines.join('\n');
    })
    .join('\n\n');
}
