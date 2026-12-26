import { getCodexStatus, runCodexChat, startCodexLogin } from "../codex.js";
import { buildPlanPrompt } from "./prompt.js";

export const codexProvider = {
  id: "codex",
  name: "Codex",
  summary: "Local Codex CLI signed in with ChatGPT. Uses your OpenAI plan.",
  implemented: true,
  roles: ["planner", "builder"],
  auth: "chatgpt-login",
  getStatus() {
    const status = getCodexStatus();
    const ready = Boolean(status.installed && status.loggedIn && status.method === "chatgpt");
    return {
      id: "codex",
      name: "Codex",
      summary: this.summary,
      implemented: true,
      ready,
      loggedIn: status.loggedIn,
      method: status.method,
      detail: ready
        ? "Signed in with ChatGPT. Omni chat uses your OpenAI plan."
        : status.detail,
      version: status.version,
      auth: this.auth,
    };
  },
  startLogin() {
    return startCodexLogin();
  },
  runChat(project, messages) {
    return runCodexChat(project, messages);
  },
  plan(project, messages) {
    return runCodexChat(project, [{ role: "user", content: buildPlanPrompt(project, messages) }]);
  },
};
