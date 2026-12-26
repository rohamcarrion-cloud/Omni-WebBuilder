import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
  rmSync,
} from "node:fs";
import { resolve } from "node:path";
import { PROJECTS_DIR, TEMPLATES_DIR } from "./paths.js";
import { readTemplate } from "./templates.js";
import { initProjectGit } from "./git.js";
import { closeProjectDb } from "./db/index.js";

function slugify(value) {
  return String(value || "site")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 40) || "site";
}

function nextPreviewPort() {
  const used = new Set(listProjects().map((project) => project.previewPort));
  let port = 5300;
  while (used.has(port)) port += 1;
  return port;
}

export function projectDir(id) {
  return resolve(PROJECTS_DIR, id);
}

export function readManifest(id) {
  const dir = projectDir(id);
  const manifest = JSON.parse(readFileSync(resolve(dir, "omni.json"), "utf8"));
  return { ...manifest, id, dir };
}

export function writeManifest(project) {
  const { dir, ...manifest } = project;
  writeFileSync(resolve(dir, "omni.json"), `${JSON.stringify(manifest, null, 2)}\n`);
}

export function listProjects() {
  if (!existsSync(PROJECTS_DIR)) return [];
  return readdirSync(PROJECTS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && existsSync(resolve(PROJECTS_DIR, entry.name, "omni.json")))
    .map((entry) => readManifest(entry.name))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function createProject({ name, templateId, database }) {
  const template = readTemplate(templateId);
  const id = `${slugify(name)}-${crypto.randomUUID().slice(0, 8)}`;
  const dir = projectDir(id);
  mkdirSync(PROJECTS_DIR, { recursive: true });
  cpSync(template.dir, dir, { recursive: true });

  const chosenDb = database || template.manifest.database || "none";
  if (chosenDb !== "none") {
    cpSync(resolve(TEMPLATES_DIR, "_shared/server"), resolve(dir, "server"), { recursive: true });
  }
  const manifest = {
    id,
    name: name || template.manifest.name,
    template: templateId,
    database: chosenDb,
    auth: Boolean(template.manifest.auth),
    previewPort: nextPreviewPort(),
    publishPort: 0,
    createdAt: new Date().toISOString(),
    schema: template.manifest.schema || { collections: [] },
    seed: template.manifest.seed || [],
    summary: template.manifest.summary,
  };
  manifest.publishPort = manifest.previewPort + 100;
  writeFileSync(resolve(dir, "omni.json"), `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(
    resolve(dir, ".env.example"),
    [
      `OMNI_PROJECT_ID=${id}`,
      `DATABASE_DRIVER=${chosenDb}`,
      chosenDb === "mysql"
        ? "DATABASE_URL=mysql://omni:omni@127.0.0.1:3307/omni_project"
        : "DATABASE_PATH=./data/app.sqlite",
      "SESSION_SECRET=change-me",
      "",
    ].join("\n"),
  );
  writeFileSync(resolve(dir, ".env"), readFileSync(resolve(dir, ".env.example")));
  writeFileSync(
    resolve(dir, "AGENTS.md"),
    `# ${manifest.name}

This is an Omni WebBuilder project. Edit files directly.

- Manifest: omni.json
- Frontend: web/
- API: server/ when a database is enabled
- Visual-edit copy: web/src/content.json
- Do not add Hostinger, PocketBase, or /hcgi/platform URLs
`,
  );
  mkdirSync(resolve(dir, "data"), { recursive: true });
  mkdirSync(resolve(dir, "uploads"), { recursive: true });
  initProjectGit(dir);
  return readManifest(id);
}

export async function deleteProject(id) {
  await closeProjectDb(id);
  rmSync(projectDir(id), { recursive: true, force: true });
}
