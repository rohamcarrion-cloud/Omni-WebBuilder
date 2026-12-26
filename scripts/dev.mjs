import { spawn } from "node:child_process";
import { existsSync, copyFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const envPath = resolve(root, ".env");
if (!existsSync(envPath)) {
  copyFileSync(resolve(root, ".env.example"), envPath);
}

function run(name, args) {
  const child = spawn("npm", args, {
    cwd: root,
    stdio: "inherit",
    env: process.env,
  });
  child.on("exit", (code) => {
    if (code && code !== 0) {
      console.error(`${name} exited with ${code}`);
      process.exit(code);
    }
  });
  return child;
}

const server = run("server", ["run", "dev:server"]);
const studio = run("studio", ["run", "dev:studio"]);

function shutdown() {
  server.kill("SIGTERM");
  studio.kill("SIGTERM");
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
