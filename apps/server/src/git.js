import { spawnSync } from "node:child_process";

function git(cwd, args) {
  const result = spawnSync("git", args, { cwd, encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || result.stdout || `git ${args.join(" ")} failed`);
  }
  return (result.stdout || "").trim();
}

export function initProjectGit(dir) {
  git(dir, ["init", "-b", "main"]);
  git(dir, ["add", "-A"]);
  git(dir, ["-c", "user.name=Omni WebBuilder", "-c", "user.email=omni@local", "commit", "-m", "Create project from template"]);
}

export function snapshot(dir, message) {
  git(dir, ["add", "-A"]);
  const status = git(dir, ["status", "--porcelain"]);
  if (!status) return git(dir, ["rev-parse", "HEAD"]);
  git(dir, ["-c", "user.name=Omni WebBuilder", "-c", "user.email=omni@local", "commit", "-m", message]);
  return git(dir, ["rev-parse", "HEAD"]);
}

export function undoLast(dir) {
  const log = git(dir, ["log", "--oneline"]);
  const lines = log.split("\n").filter(Boolean);
  if (lines.length < 2) {
    throw new Error("Nothing to undo");
  }
  git(dir, ["reset", "--hard", "HEAD~1"]);
  return git(dir, ["rev-parse", "HEAD"]);
}

export function history(dir) {
  const log = git(dir, ["log", "--pretty=format:%h %s"]);
  return log.split("\n").filter(Boolean);
}
