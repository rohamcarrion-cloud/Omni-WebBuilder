import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { TEMPLATES_DIR } from "./paths.js";

export function listTemplates() {
  if (!existsSync(TEMPLATES_DIR)) return [];
  return readdirSync(TEMPLATES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith("_"))
    .filter((entry) => existsSync(resolve(TEMPLATES_DIR, entry.name, "omni.json")))
    .map((entry) => {
      const manifestPath = resolve(TEMPLATES_DIR, entry.name, "omni.json");
      const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
      return {
        id: entry.name,
        name: manifest.name,
        summary: manifest.summary,
        category: manifest.category,
        database: manifest.database || "none",
        auth: Boolean(manifest.auth),
      };
    });
}

export function readTemplate(templateId) {
  const dir = resolve(TEMPLATES_DIR, templateId);
  const manifest = JSON.parse(readFileSync(resolve(dir, "omni.json"), "utf8"));
  return { id: templateId, dir, manifest };
}
