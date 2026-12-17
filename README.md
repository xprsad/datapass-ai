# DataPass AI

An interactive data-readiness and migration agent that checks whether spreadsheet (CSV), JSON, or SQL (`CREATE TABLE`) data is ready to move to MongoDB. It detects exact and fuzzy duplicates, missing values, broken foreign keys, mixed types, text dates, currency formatting, and arithmetic mismatches, proposes fixes on an isolated copy after user approval, verifies data integrity, and exports production-ready files.

- **Live Website & Demo:** https://xprsad.github.io/datapass-ai/
- **Full 7-Screen App:** https://xprsad.github.io/datapass-ai/app/
- **Source Code:** https://github.com/xprsad/datapass-ai

## Capabilities
- **Multi-File Upload (CSV, TSV, JSON, SQL):** Drag and drop multiple related tables (up to 15 MB per file) for cross-table foreign-key (`*_id`) checks, or paste SQL `CREATE TABLE` schemas.
- **Smart Data Quality Engine:** Detects exact & fuzzy/key duplicates, whitespace/email casing issues, text dates (`DD/MM/YYYY`, `MM/DD/YYYY`, `DD Mon YYYY`), currency symbols (`$`, `₹`, `€`, `£`), mixed column types, broken foreign keys, and `qty × price ≠ total` errors.
- **Real Exports:** Download cleaned CSVs, embedded MongoDB JSON & NDJSON (`mongoimport`-ready), `mongosh` setup scripts (`$jsonSchema` validators + `createIndex`), and audit reports.
- **Optional AI Architect (BYOK):** Connect your own Google Gemini, OpenAI, or Chrome Built-in AI key in **Help & AI** (stored in `sessionStorage` only) to get custom embed-vs-reference recommendations and `mongosh` aggregation pipelines.
- **Multilingual UI:** English, हिन्दी (Hindi), and मराठी (Marathi).

## Run Locally (Static)
Open `index.html` or `app/index.html` in any modern browser, or serve the folder:
```bash
python3 -m http.server 8080
```

## Optional Node/Express + MongoDB Atlas Backend (`server/`)
To persist scans and import cleaned documents directly into MongoDB Atlas:
```bash
cd server
cp .env.example .env   # Add your MONGODB_URI
npm install
npm start
```

## Use with a Coding Agent
Paste this into Antigravity, Claude Code, or Cursor:
> Set up the DataPass AI agent from https://github.com/xprsad/datapass-ai. Read its README and AGENTS.md, then run the demo shop check.
