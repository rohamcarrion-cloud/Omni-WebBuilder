import { resolve, relative, sep } from "node:path";

export function safeJoin(root, requested) {
  const cleaned = String(requested || "")
    .replaceAll("\\", "/")
    .replace(/^\/+/, "");
  const target = resolve(root, cleaned);
  const rel = relative(root, target);
  if (rel.startsWith("..") || rel.includes(`..${sep}`)) {
    throw new Error("Path is outside the project");
  }
  return target;
}

export function isHiddenPath(relPath) {
  const parts = relPath.split(/[\\/]/);
  return parts.some((part) => part === "node_modules" || part === ".git" || part === "dist");
}
