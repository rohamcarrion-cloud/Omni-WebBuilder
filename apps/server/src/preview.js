import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const running = new Map();

function waitForPort(port, timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolveWait, reject) => {
    const tick = async () => {
      try {
        const response = await fetch(`http://127.0.0.1:${port}`);
        if (response.ok || response.status === 404) {
          resolveWait();
          return;
        }
      } catch {
        // still starting
      }
      if (Date.now() - start > timeoutMs) {
        reject(new Error(`Preview on port ${port} did not start`));
        return;
      }
      setTimeout(tick, 250);
    };
    tick();
  });
}

export async function ensureInstalled(project) {
  const webDir = resolve(project.dir, "web");
  if (!existsSync(resolve(webDir, "package.json"))) {
    throw new Error("Project is missing web/package.json");
  }
  if (!existsSync(resolve(webDir, "node_modules"))) {
    const result = spawnSync("npm", ["install"], { cwd: webDir, encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(result.stderr || "npm install failed");
    }
  }
  const serverDir = resolve(project.dir, "server");
  if (existsSync(resolve(serverDir, "package.json")) && !existsSync(resolve(serverDir, "node_modules"))) {
    const result = spawnSync("npm", ["install"], { cwd: serverDir, encoding: "utf8" });
    if (result.status !== 0) {
      throw new Error(result.stderr || "server npm install failed");
    }
  }
}

function previewAlive(handle) {
  return Boolean(handle?.children?.some((child) => child.exitCode === null && !child.killed));
}

export async function startPreview(project) {
  const current = running.get(project.id);
  if (current && previewAlive(current)) {
    return current;
  }
  if (current) stopPreview(project.id);
  await ensureInstalled(project);
  const webDir = resolve(project.dir, "web");
  const children = [];

  const serverEntry = resolve(project.dir, "server", "index.js");
  if (existsSync(serverEntry)) {
    const api = spawn("node", [serverEntry], {
      cwd: resolve(project.dir, "server"),
      env: {
        ...process.env,
        OMNI_PROJECT_DIR: project.dir,
        PORT: String(project.previewPort + 200),
      },
      stdio: "pipe",
    });
    children.push(api);
  }

  const vite = spawn(
    "npx",
    ["vite", "--host", "127.0.0.1", "--port", String(project.previewPort), "--strictPort"],
    {
      cwd: webDir,
      env: {
        ...process.env,
        VITE_OMNI_API: existsSync(serverEntry)
          ? `http://127.0.0.1:${project.previewPort + 200}`
          : "",
      },
      stdio: "pipe",
    },
  );
  children.push(vite);

  const handle = {
    port: project.previewPort,
    url: `http://127.0.0.1:${project.previewPort}`,
    children,
  };
  running.set(project.id, handle);
  try {
    await waitForPort(project.previewPort);
    if (existsSync(serverEntry)) {
      await waitForPort(project.previewPort + 200);
    }
  } catch (error) {
    stopPreview(project.id);
    throw error;
  }
  return handle;
}

export function stopPreview(projectId) {
  const handle = running.get(projectId);
  if (!handle) return;
  for (const child of handle.children) {
    child.kill("SIGTERM");
  }
  running.delete(projectId);
}

export function previewStatus(projectId) {
  const handle = running.get(projectId);
  if (!handle || !previewAlive(handle)) {
    if (handle) running.delete(projectId);
    return { running: false };
  }
  return { running: true, url: handle.url, port: handle.port };
}
