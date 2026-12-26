import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildProjectPrompt } from "./intelligence/prompt.js";

const CODEX_CANDIDATES = [
  process.env.CODEX_BIN,
  "codex",
  `${process.env.HOME || ""}/.local/bin/codex`,
].filter(Boolean);

export function resolveCodexBin() {
  for (const candidate of CODEX_CANDIDATES) {
    if (candidate === "codex") return candidate;
    if (existsSync(candidate)) return candidate;
  }
  return "codex";
}

export function parseLoginStatus(output) {
  const text = String(output || "").trim();
  const loggedIn = /logged in/i.test(text) && !/not logged in/i.test(text);
  const method = /chatgpt/i.test(text)
    ? "chatgpt"
    : /api key/i.test(text)
      ? "api-key"
      : loggedIn
        ? "unknown"
        : "none";
  return { loggedIn, method, raw: text };
}

export function getCodexStatus() {
  const bin = resolveCodexBin();
  const version = spawnSync(bin, ["--version"], { encoding: "utf8" });
  if (version.error || version.status !== 0) {
    return {
      installed: false,
      loggedIn: false,
      method: "none",
      detail: "Codex CLI is not installed or not on PATH.",
    };
  }
  const status = spawnSync(bin, ["login", "status"], { encoding: "utf8" });
  const parsed = parseLoginStatus(`${status.stdout || ""}\n${status.stderr || ""}`);
  return {
    installed: true,
    loggedIn: parsed.loggedIn,
    method: parsed.method,
    detail: parsed.raw || "Codex login status unavailable.",
    version: (version.stdout || version.stderr || "").trim(),
  };
}

export function startCodexLogin() {
  const current = getCodexStatus();
  if (!current.installed) {
    const error = new Error(current.detail);
    error.status = 400;
    throw error;
  }
  if (current.loggedIn && current.method === "chatgpt") {
    return { started: false, ...current };
  }
  const child = spawn(resolveCodexBin(), ["login"], {
    detached: true,
    stdio: "ignore",
  });
  child.unref();
  return {
    started: true,
    installed: true,
    loggedIn: false,
    method: "none",
    detail: "Finish signing in with ChatGPT in the browser window Codex opens.",
  };
}

export async function runCodexChat(project, messages) {
  const status = getCodexStatus();
  if (!status.installed) {
    const error = new Error("Install the Codex CLI, then sign in with ChatGPT to use Omni chat.");
    error.status = 400;
    throw error;
  }
  if (!status.loggedIn) {
    const error = new Error("Sign in with Codex to use your ChatGPT plan. Omni chat does not need an API key.");
    error.status = 401;
    throw error;
  }
  if (status.method === "api-key") {
    const error = new Error(
      "Codex is signed in with an API key, which bills API usage. Sign in with ChatGPT instead to use your OpenAI plan.",
    );
    error.status = 400;
    throw error;
  }

  const prompt = buildProjectPrompt(project, messages);

  const outputDir = mkdtempSync(join(tmpdir(), "omni-codex-"));
  const lastMessagePath = join(outputDir, "last-message.txt");
  const bin = resolveCodexBin();

  const result = await new Promise((resolve, reject) => {
    const child = spawn(
      bin,
      [
        "exec",
        "-C",
        project.dir,
        "--skip-git-repo-check",
        "--approve-for-me",
        "--output-last-message",
        lastMessagePath,
        prompt,
      ],
      {
        cwd: project.dir,
        env: process.env,
        stdio: ["ignore", "pipe", "pipe"],
      },
    );
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    const timer = setTimeout(() => {
      child.kill("SIGTERM");
      reject(new Error("Codex chat timed out after 8 minutes."));
    }, 8 * 60 * 1000);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code !== 0) {
        reject(new Error(stderr.trim() || stdout.trim() || `Codex exited with ${code}`));
        return;
      }
      resolve(stdout);
    });
  });

  const reply = existsSync(lastMessagePath)
    ? readFileSync(lastMessagePath, "utf8").trim()
    : String(result || "").trim();
  return { reply: reply || "Codex finished. Review the preview." };
}
