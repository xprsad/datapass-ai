import "dotenv/config";
import crypto from "node:crypto";
import express from "express";
import cors from "cors";
import { MongoClient } from "mongodb";

const app = express();
app.use(cors());
app.use(express.json({ limit: "15mb" }));

const PORT = process.env.PORT || 3000;
const MONGODB_URI = process.env.MONGODB_URI || "";
const MONGODB_DB = process.env.MONGODB_DB || "datapass_ai";

let mongoClient = null;
async function getDb() {
  if (!MONGODB_URI) return null;
  if (!mongoClient) {
    mongoClient = new MongoClient(MONGODB_URI);
    await mongoClient.connect();
  }
  return mongoClient.db(MONGODB_DB);
}

// In-memory project store (with optional MongoDB persistence)
const projects = new Map();

function analyzeTables(tables) {
  const issues = [];
  for (const [name, t] of Object.entries(tables)) {
    const cols = t.cols || [];
    const rows = t.rows || [];
    const startCol = /^id$/i.test(cols[0]) ? 1 : 0;
    const seen = new Map();
    const dupPairs = [];

    rows.forEach((r, i) => {
      const key = JSON.stringify(r.slice(startCol).map((v) => String(v ?? "").trim().toLowerCase()));
      if (seen.has(key)) dupPairs.push([i, seen.get(key)]);
      else seen.set(key, i);
    });
    if (dupPairs.length) {
      issues.push({
        id: `dup:${name}`,
        kind: "dup",
        table: name,
        fixable: true,
        count: dupPairs.length,
        dupPairs,
        message: `${dupPairs.length} duplicate row(s) in ${name}`
      });
    }

    cols.forEach((col, j) => {
      const missing = rows.filter((r) => !String(r[j] ?? "").trim()).length;
      if (missing) {
        issues.push({
          id: `miss:${name}:${col}`,
          kind: "miss",
          table: name,
          col,
          fixable: false,
          count: missing,
          message: `${missing} missing value(s) in ${name}.${col}`
        });
      }
      const fkMatch = col.match(/^(.+)_id$/i);
      const refTable = fkMatch && (tables[`${fkMatch[1]}s`] || tables[fkMatch[1]]);
      if (refTable) {
        const refIds = new Set(refTable.rows.map((r) => String(r[0]).trim()));
        const broken = rows.filter((r) => String(r[j] ?? "").trim() && !refIds.has(String(r[j]).trim())).length;
        if (broken) {
          issues.push({
            id: `rel:${name}:${col}`,
            kind: "rel",
            table: name,
            col,
            fixable: false,
            count: broken,
            message: `${broken} broken foreign key(s) in ${name}.${col}`
          });
        }
      }
    });
  }
  const verdict = !issues.length ? "READY" : issues.some((i) => !i.fixable) ? "NEEDS EXPERT" : "FIX FIRST";
  return { verdict, issues };
}

app.get("/api/health", async (_req, res) => {
  try {
    const db = await getDb();
    res.json({ ok: true, mongodbConnected: Boolean(db) });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post("/api/upload", (req, res) => {
  const { tables } = req.body || {};
  if (!tables || typeof tables !== "object") {
    return res.status(400).json({ error: "Expected { tables: { [name]: { cols, rows } } }" });
  }
  const id = crypto.randomUUID();
  projects.set(id, {
    id,
    original: tables,
    copy: structuredClone(tables),
    approvals: {},
    audit: [],
    lastScan: null,
    createdAt: new Date().toISOString()
  });
  res.json({ projectId: id, tables: Object.keys(tables) });
});

app.post("/api/scan", (req, res) => {
  const { projectId } = req.body || {};
  const proj = projects.get(projectId);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  proj.lastScan = analyzeTables(proj.copy);
  res.json({ projectId, ...proj.lastScan });
});

app.get("/api/status/:projectId", (req, res) => {
  const proj = projects.get(req.params.projectId);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  res.json({
    projectId: proj.id,
    createdAt: proj.createdAt,
    approvals: proj.approvals,
    audit: proj.audit,
    lastScan: proj.lastScan
  });
});

app.post("/api/approve", (req, res) => {
  const { projectId, issueId, approved } = req.body || {};
  const proj = projects.get(projectId);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  proj.approvals[issueId] = Boolean(approved);
  proj.audit.push(`${new Date().toISOString()} — ${approved ? "Approved" : "Rejected"}: ${issueId}`);
  res.json({ ok: true, approvals: proj.approvals });
});

app.post("/api/rerun", (req, res) => {
  const { projectId } = req.body || {};
  const proj = projects.get(projectId);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  const scan = analyzeTables(proj.copy);
  for (const issue of scan.issues) {
    if (issue.kind === "dup" && proj.approvals[issue.id]) {
      const drop = new Set(issue.dupPairs.map((p) => p[0]));
      proj.copy[issue.table].rows = proj.copy[issue.table].rows.filter((_, idx) => !drop.has(idx));
    }
  }
  proj.lastScan = analyzeTables(proj.copy);
  res.json({ projectId, ...proj.lastScan });
});

app.get("/api/report/:projectId", (req, res) => {
  const proj = projects.get(req.params.projectId);
  if (!proj) return res.status(404).json({ error: "Project not found" });
  res.json({
    projectId: proj.id,
    lastScan: proj.lastScan,
    audit: proj.audit,
    copy: proj.copy
  });
});

app.post("/api/mongo/import", async (req, res) => {
  try {
    const db = await getDb();
    if (!db) return res.status(400).json({ error: "MONGODB_URI is not configured on the server." });
    const { collection, docs } = req.body || {};
    if (!collection || !Array.isArray(docs) || !docs.length) {
      return res.status(400).json({ error: "Expected { collection, docs: [...] }" });
    }
    const result = await db.collection(collection).insertMany(docs);
    res.json({ ok: true, insertedCount: result.insertedCount, collection });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/delete/:projectId", (req, res) => {
  const existed = projects.delete(req.params.projectId);
  res.json({ ok: existed });
});

app.listen(PORT, () => {
  console.log(`DataPass AI server listening on http://localhost:${PORT}`);
});
