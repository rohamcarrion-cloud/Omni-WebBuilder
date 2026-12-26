import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { ensureInstalled } from "./preview.js";

const published = new Map();

export async function publishLocal(project) {
  await ensureInstalled(project);
  const webDir = resolve(project.dir, "web");
  const build = spawnSync("npm", ["run", "build"], { cwd: webDir, encoding: "utf8" });
  if (build.status !== 0) {
    throw new Error(build.stderr || "Production build failed");
  }
  if (published.has(project.id)) {
    published.get(project.id).kill("SIGTERM");
  }
  const port = project.publishPort || project.previewPort + 100;
  const child = spawn(
    "npx",
    ["vite", "preview", "--host", "127.0.0.1", "--port", String(port), "--strictPort"],
    { cwd: webDir, stdio: "pipe" },
  );
  published.set(project.id, child);
  return { url: `http://127.0.0.1:${port}`, port };
}

export function publishStatus(projectId) {
  return { published: published.has(projectId) };
}
