import express from "express";
import cors from "cors";
import multer from "multer";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { config } from "./config.js";
import { EXPORTS_DIR, STUDIO_DIST } from "./paths.js";
import { listTemplates } from "./templates.js";
import {
  createProject,
  deleteProject,
  listProjects,
  readManifest,
} from "./projects.js";
import { listFiles, readProjectFile, writeProjectFile } from "./files.js";
import { previewStatus, startPreview, stopPreview } from "./preview.js";
import { openProjectDb } from "./db/index.js";
import { readTemplate } from "./templates.js";
import { runChat } from "./chat.js";
import { getCodexStatus, startCodexLogin } from "./codex.js";
import {
  getIntelligenceStatus,
  runIntelligencePlan,
  selectProvider,
  startProviderLogin,
} from "./intelligence/index.js";
import { history, snapshot, undoLast } from "./git.js";
import { exportProject } from "./export.js";
import { publishLocal } from "./publish.js";

const app = express();
const upload = multer({ dest: resolve(process.cwd(), "../../uploads-tmp") });

app.use(cors({ origin: [config.studioOrigin, "http://localhost:5174", "http://127.0.0.1:5174"] }));
app.use(express.json({ limit: "8mb" }));

function sendError(res, error) {
  res.status(error.status || 500).json({ error: error.message || "Unexpected error" });
}

app.get("/api/health", (_req, res) => {
  const intelligence = getIntelligenceStatus();
  const codex = getCodexStatus();
  res.json({
    ok: true,
    chat: intelligence.ready,
    intelligence,
    codex,
    mysql: config.mysql,
  });
});

app.get("/api/intelligence", (_req, res) => {
  res.json(getIntelligenceStatus());
});

app.post("/api/intelligence/select", (req, res) => {
  try {
    res.json(selectProvider(req.body?.id));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/intelligence/:id/login", async (req, res) => {
  try {
    res.json(await startProviderLogin(req.params.id));
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/codex/status", (_req, res) => {
  res.json(getCodexStatus());
});

app.post("/api/codex/login", (_req, res) => {
  try {
    res.json(startCodexLogin());
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/templates", (_req, res) => {
  res.json({ templates: listTemplates() });
});

app.get("/api/projects", (_req, res) => {
  res.json({ projects: listProjects() });
});

app.post("/api/projects", async (req, res) => {
  try {
    const project = createProject(req.body || {});
    const db = await openProjectDb(project);
    const seed = readTemplate(project.template).manifest.seed || [];
    const collection = project.schema?.collections?.[0]?.name;
    if (db && collection && seed.length) {
      const existing = await db.listRecords(collection);
      if (!existing.length) {
        for (const row of seed) {
          await db.createRecord(collection, row);
        }
      }
    }
    await startPreview(project);
    res.json({ project, preview: previewStatus(project.id) });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/projects/:id", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const preview = previewStatus(project.id).running
      ? previewStatus(project.id)
      : await startPreview(project).then(() => previewStatus(project.id));
    res.json({ project, preview, history: history(project.dir) });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete("/api/projects/:id", async (req, res) => {
  try {
    stopPreview(req.params.id);
    await deleteProject(req.params.id);
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/projects/:id/files", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    res.json({ files: listFiles(project.dir) });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/projects/:id/file", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    res.json({ path: req.query.path, contents: readProjectFile(project.dir, req.query.path) });
  } catch (error) {
    sendError(res, error);
  }
});

app.put("/api/projects/:id/file", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    snapshot(project.dir, `Edit ${req.body.path}`);
    writeProjectFile(project.dir, req.body.path, req.body.contents ?? "");
    res.json({ ok: true });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/chat", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const result = await runChat(project, req.body.messages || []);
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/plan", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const result = await runIntelligencePlan(project, req.body.messages || []);
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/projects/:id/data", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const db = await openProjectDb(project);
    if (!db) {
      res.json({ driver: "none", collections: [] });
      return;
    }
    res.json({ driver: db.driver, collections: await db.listCollections() });
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/projects/:id/data/:collection", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const db = await openProjectDb(project);
    if (!db) throw Object.assign(new Error("This project has no database"), { status: 400 });
    const records = (await db.listRecords(req.params.collection, { query: req.query.q || "" })).map((record) => {
      const { password_hash, token, ...safe } = record;
      return safe;
    });
    res.json({ records });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/data/:collection", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const db = await openProjectDb(project);
    const record = await db.createRecord(req.params.collection, req.body || {});
    res.json({ record });
  } catch (error) {
    sendError(res, error);
  }
});

app.put("/api/projects/:id/data/:collection/:recordId", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const db = await openProjectDb(project);
    const record = await db.updateRecord(req.params.collection, req.params.recordId, req.body || {});
    res.json({ record });
  } catch (error) {
    sendError(res, error);
  }
});

app.delete("/api/projects/:id/data/:collection/:recordId", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const db = await openProjectDb(project);
    const ok = await db.deleteRecord(req.params.collection, req.params.recordId);
    res.json({ ok });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/content", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const contentPath = resolve(project.dir, "web/src/content.json");
    const content = existsSync(contentPath) ? JSON.parse(readFileSync(contentPath, "utf8")) : {};
    const key = String(req.body.key || "");
    if (!key) throw Object.assign(new Error("Missing content key"), { status: 400 });
    snapshot(project.dir, `Visual edit ${key}`);
    content[key] = req.body.value;
    writeFileSync(contentPath, `${JSON.stringify(content, null, 2)}\n`);
    res.json({ content });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/undo", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    undoLast(project.dir);
    res.json({ ok: true, history: history(project.dir) });
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/export", (req, res) => {
  try {
    const project = readManifest(req.params.id);
    const result = exportProject(project);
    res.json(result);
  } catch (error) {
    sendError(res, error);
  }
});

app.get("/api/exports/:name", (req, res) => {
  const file = resolve(EXPORTS_DIR, req.params.name);
  if (!existsSync(file)) {
    res.status(404).json({ error: "Export not found" });
    return;
  }
  res.download(file);
});

app.post("/api/projects/:id/publish", async (req, res) => {
  try {
    const project = readManifest(req.params.id);
    snapshot(project.dir, "Publish local preview");
    res.json(await publishLocal(project));
  } catch (error) {
    sendError(res, error);
  }
});

app.post("/api/projects/:id/uploads", upload.single("file"), (req, res) => {
  try {
    const project = readManifest(req.params.id);
    mkdirSync(resolve(project.dir, "uploads"), { recursive: true });
    res.json({ ok: true, file: req.file?.originalname || null });
  } catch (error) {
    sendError(res, error);
  }
});

if (existsSync(STUDIO_DIST)) {
  app.use(express.static(STUDIO_DIST));
}

app.listen(config.port, "127.0.0.1", () => {
  mkdirSync(EXPORTS_DIR, { recursive: true });
  console.log(`Omni WebBuilder API on http://127.0.0.1:${config.port}`);
});
