# DataPass AI

An agent that checks whether spreadsheet (CSV) data is ready to move to MongoDB. It finds duplicates, missing values, broken links, mixed types, text dates and wrong totals, proposes fixes, and only changes a sample copy after you approve.

- `index.html` is the project website with a live demo.
- `app/index.html` is the full 7-screen app (Home, Upload, Scan, Results, Fixes, Report, Help). English, Hindi, Marathi.

## Run it
Open `index.html` in a browser. No install and no server needed.

## Put it online (GitHub Pages)
1. Push this folder to a GitHub repo named `datapass-ai`.
2. Repo Settings > Pages > Deploy from branch > `main` > `/ (root)`.
3. Your site is live at `https://iiicodee.github.io/datapass-ai/` and the app at `https://iiicodee.github.io/datapass-ai/app/`.

## Use it with a coding agent
Paste this into Claude Code, Antigravity or Cursor:

> Set up the DataPass AI agent from https://github.com/iiicodee/datapass-ai. Read its README and AGENTS.md, then run the demo shop check.

## Limits
- Runs fully in the browser. There is no server, MongoDB Atlas, Vector Search or automatic expiry yet; these show as UNKNOWN.
- Only CSV is analysed. SQL schema text is detected but not checked.
- Use fictional or public data only. Never paste passwords, connection strings, payment or ID details.
