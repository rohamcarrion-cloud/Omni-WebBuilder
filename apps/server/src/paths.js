import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));

export const ROOT = resolve(here, "../../..");
export const PROJECTS_DIR = resolve(ROOT, "projects");
export const TEMPLATES_DIR = resolve(ROOT, "templates");
export const EXPORTS_DIR = resolve(ROOT, "exports");
export const STUDIO_DIST = resolve(ROOT, "apps/studio/dist");
