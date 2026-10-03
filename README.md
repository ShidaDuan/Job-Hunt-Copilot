# Job Hunt Copilot

**LLM-Powered Research & Decision Platform**

[![Live Demo](https://img.shields.io/badge/Live-Demo-blue)](https://job-hunt-copilot-235664650102.us-west1.run.app)

---

## Overview

Job Hunt Copilot is an end-to-end LLM application that converts unstructured inputs — resumes, job descriptions, and PDFs — into structured, decision-ready outputs. The application uses Gemini to perform structured extraction, semantic scoring, document rewriting, and interactive conversational coaching, surfacing results through scoring dashboards, Sankey visualizations, and analytics panels.

The core engineering pattern is intentionally general:

```
Unstructured Data  →  LLM Extraction / Reasoning  →  Structured JSON Output  →  Analytics / Decision Support
```

Although the domain here is job search, the same pipeline architecture applies to any workflow where unstructured information needs to be transformed into scored, ranked, or reasoned-over structured data — filings analysis, transcript review, research summarization, or document intelligence.

---

## Architecture

```
PDF / Resume / Job Description / User Context
                    |
                    ▼
          Ingestion & Parsing Layer
      (PDF-to-text via Gemini multimodal,
       ZIP import, text normalization)
                    |
                    ▼
         Gemini LLM Reasoning Layer
      (task-specific model configurations:
       gemini-2.5-flash for scoring/extraction,
       gemini-2.5-pro for rewriting/generation,
       chat model with Search Grounding for coaching)
                    |
                    ▼
       Structured JSON Output Schemas
      (typed response schemas enforced via
       Gemini responseSchema / responseMimeType)
                    |
                    ▼
    Scoring / Analytics / UI Components
      (fit score radar, Sankey funnel,
       interview pipeline tracker,
       LaTeX resume editor, chat coach)
```

---

## Technical Highlights

- **Gemini model integration** — three task-specific model configurations (extraction, generation, chat) with per-task temperature tuning
- **Structured JSON output schemas** — `responseSchema` and `responseMimeType: "application/json"` enforced on all extraction endpoints to guarantee typed outputs
- **Multi-modal document handling** — PDF ingestion via Gemini's inline data API; ZIP batch import for application history
- **Google Search Grounding** — interview coach uses live search grounding to surface role-specific, company-specific questions
- **Reusable service layer** — all LLM calls are isolated in `services/geminiService.ts` with typed inputs, typed outputs, and error boundaries
- **React + TypeScript application** — full component hierarchy with shared context state, typed application data model, and Recharts analytics
- **Sankey attribution dashboards** — application funnel visualized as a Sankey diagram using Recharts

---

## Project Structure

```
├── services/
│   └── geminiService.ts      # All Gemini API calls — model configs, prompts, structured schemas
├── components/
│   ├── ResumeMatcher.tsx     # PDF upload, fit scoring, resume rewriting, structured extraction
│   ├── StrategyDashboard.tsx # Application logger, pipeline tracker, Sankey funnel
│   ├── AnalyticsPage.tsx     # Analytics views and charts
│   ├── AnalyticsPanel.tsx    # Reusable analytics sub-panel
│   ├── ActionCenter.tsx      # Email drafting, action recommendations
│   ├── ApplicationDetailModal.tsx  # Per-application detail, interview rounds
│   ├── InterviewChatModal.tsx      # LLM-powered mock interview chat
│   └── HistoryImporter.tsx         # ZIP/CSV batch application import
├── contexts/
│   └── JobContext.tsx        # Global application state and data operations
├── types.ts                  # Shared TypeScript types (Application, FitDimension, etc.)
├── App.tsx                   # Root layout and routing
├── index.tsx                 # React entry point
├── vite.config.ts            # Vite build config and environment variable handling
└── index.html                # Entry HTML with Tailwind and import maps
```

---

## Running Locally

**Prerequisites:** Node.js 18+

```bash
# 1. Install dependencies
npm install

# 2. Create your local environment file
cp .env.example .env.local
# Then edit .env.local and set your GEMINI_API_KEY

# 3. Start the development server
npm run dev
# App runs at http://localhost:3000

# Build for production
npm run build
```

---

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your key:

```
GEMINI_API_KEY=your_api_key_here
```

`.env.local` is excluded from version control by `.gitignore`. **Never commit a file containing a real API key.**

---

## Production Considerations

> **This repository is a prototype.** In a production deployment, LLM requests should be routed through a server-side API layer so that provider credentials are never exposed to the browser.

The current architecture inlines the API key into the client-side bundle at build time via `vite.config.ts`. This is acceptable for local development and demo deployments, but is not suitable for a multi-user or public-facing production system.

Additional production concerns worth addressing before wider deployment:

- **Server-side API proxy** — move all Gemini calls behind an authenticated backend endpoint
- **Rate limiting and retries** — Gemini API calls currently have no retry logic or request throttling
- **Request logging and observability** — LLM inputs, outputs, latencies, and token counts are not currently logged
- **Schema validation** — structured JSON outputs from Gemini are parsed directly; a validation layer (e.g. Zod) would catch malformed responses earlier
- **Error surfaces** — several error paths currently return silent fallback values; typed error states would improve debuggability

---

## Transferability

Although the domain is job search, the core engineering pattern generalizes directly to other unstructured-information workflows:

| Source | LLM Operation | Structured Output | Downstream Use |
|---|---|---|---|
| Earnings transcripts / filings | Extraction + reasoning | Scored JSON signals | Scoring / ranking / alerting |
| Research notes / news | Summarization + classification | Tagged structured records | Search / filtering / attribution |
| Contract / legal documents | Clause extraction | Typed data model | Review / compliance / diff |
| Resumes / job descriptions | Semantic matching | Multi-dimensional fit scores | Ranking / recommendation |

The service layer pattern — isolated LLM functions with typed schemas, task-specific model configs, and structured output enforcement — is directly reusable across these domains.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Tailwind CSS |
| LLM | Google Gemini (`@google/genai`) |
| Charts | Recharts |
| Build | Vite |
| Deployment | GCP Cloud Run |
