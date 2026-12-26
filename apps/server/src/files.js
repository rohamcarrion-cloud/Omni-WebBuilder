import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { isHiddenPath, safeJoin } from "./fs-safe.js";

export function listFiles(projectDir, current = "") {
  const root = safeJoin(projectDir, current);
  if (!existsSync(root)) return [];
  const entries = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const rel = relative(projectDir, resolve(root, entry.name));
    if (isHiddenPath(rel)) continue;
    if (entry.isDirectory()) {
      entries.push({ path: rel, type: "dir", children: listFiles(projectDir, rel) });
    } else {
      entries.push({ path: rel, type: "file", size: statSync(resolve(root, entry.name)).size });
    }
  }
  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

export function readProjectFile(projectDir, relPath) {
  const target = safeJoin(projectDir, relPath);
  return readFileSync(target, "utf8");
}

export function writeProjectFile(projectDir, relPath, contents) {
  const target = safeJoin(projectDir, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, contents);
}
