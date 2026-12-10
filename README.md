# Lacuna — Academic Research Gap Finder

Lacuna helps students uncover under-explored gaps in any research area without spending hours juggling search tabs, skimming dozens of PDFs, and manually comparing spreadsheets. Everything runs on **100% free services** — keyless open academic databases, free-tier Gemini AI, and local browser storage.

## Key Features

- **Multi-Source Free Academic Search**: Queries **OpenAlex**, **arXiv**, **Crossref**, and **Europe PMC** simultaneously with automatic deduplication by DOI and title.
- **Smart Keyword Expansion & 4-Angle Sweep**: Breaks out of narrow keyword traps by generating four complementary scholarly search angles from a plain-English research question.
- **Unified Paper Ingestion**:
  - Bulk **Links / DOIs / Bookmarks** resolver (arXiv URLs, DOIs, OpenAlex links, or titles)
  - Drag-and-drop **PDF upload** with structured method, dataset, finding, and limitation extraction
  - **BibTeX (`.bib`)** parser and manual bookmark entry
- **Method × Domain Coverage Heatmap Matrix**: Classifies every paper onto normalized research method and domain axes to surface dense clusters versus empty gap intersections, complete with **live external database cell verification** and editable paper reclassification.
- **Ranked Research Gap Briefs, Limitations & Tensions**: Synthesizes ranked, citation-backed research gaps, recurring limitation clusters, cross-paper methodological trade-offs, side-by-side paper comparison, and a 1-page **Research Proposal Brief** generator.
- **Local Persistence & Portable Exports**: Saves multiple literature reviews locally in the browser and exports directly to **Markdown (`.md`)**, **CSV (`.csv`)**, **BibTeX (`.bib`)**, and shareable workspace backups (**`.lacuna.json`**).

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Vite, Lucide Icons
- **Backend**: Express (runs locally via `server.ts` and deploys as a Vercel Serverless Function via `api/index.ts`)
- **AI**: `@google/genai` using free-tier `gemini-4-hydrogen` (server-side only)
- **Open Academic APIs**: OpenAlex, arXiv, Crossref, Europe PMC (no API keys required)

## Local Development

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment variables**

   Copy `.env.example` to `.env` and set your free Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey):

   ```bash
   cp .env.example .env
   ```

3. **Start the development server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Deploying to Vercel (Free Hobby Tier)

This repository is pre-configured for Vercel with `vercel.json` and the serverless Express handler in `api/index.ts`:

1. Push this repository to GitHub.
2. Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository.
3. Keep the detected **Vite** build settings (`npm run build`, output directory `dist`).
4. Under **Environment Variables**, add:
   - `GEMINI_API_KEY` = your free Gemini API key
5. Click **Deploy**.

> **Note on Vercel Free-Tier PDF Uploads:** Vercel Serverless Functions enforce a 4.5 MB HTTP request payload limit, which supports PDF uploads up to ~3 MB when base64-encoded. For larger PDFs, compress the file or paste the paper's DOI/arXiv link in the **Links & DOIs** tab.

## Scripts

- `npm run dev` — Run full-stack Express + Vite development server on port 3000
- `npm run build` — Build production frontend bundle to `dist/`
- `npm run start` — Serve production build with Express (`NODE_ENV=production`)
- `npm run lint` — TypeScript type check (`tsc --noEmit`)

## License

Apache-2.0
