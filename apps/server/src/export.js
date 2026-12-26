import { cpSync, mkdirSync, writeFileSync, existsSync, rmSync } from "node:fs";
import { resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { EXPORTS_DIR } from "./paths.js";

export function exportProject(project) {
  mkdirSync(EXPORTS_DIR, { recursive: true });
  const stamp = new Date().toISOString().replaceAll(":", "").slice(0, 15);
  const folder = resolve(EXPORTS_DIR, `${project.id}-${stamp}`);
  if (existsSync(folder)) rmSync(folder, { recursive: true, force: true });
  cpSync(project.dir, folder, {
    recursive: true,
    filter: (source) => !source.includes("node_modules") && !source.includes("/.git/") && !source.endsWith("/.git"),
  });
  writeFileSync(
    resolve(folder, "HOW-TO-RUN.md"),
    `# Run ${project.name}

This export is a normal local project. It does not depend on Hostinger, PocketBase, or Omni preview URLs.

## Requirements

- Node.js 22+
- npm
- If this project uses MySQL, start MySQL and copy \`.env.example\` to \`.env\`

## Start

\`\`\`bash
cd web
npm install
npm run dev
\`\`\`

${project.database && project.database !== "none" ? `In a second terminal:

\`\`\`bash
cd server
npm install
npm start
\`\`\`
` : ""}
Open the Vite URL shown in the terminal.

Database driver: ${project.database || "none"}
`,
  );
  const archive = `${folder}.tar.gz`;
  const packed = spawnSync("tar", ["-czf", archive, "-C", EXPORTS_DIR, `${project.id}-${stamp}`], {
    encoding: "utf8",
  });
  if (packed.status !== 0) {
    throw new Error(packed.stderr || "Failed to create export archive");
  }
  return { folder, archive };
}
