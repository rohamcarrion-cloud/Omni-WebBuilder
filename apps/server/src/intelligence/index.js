import { config } from "../config.js";
import { codexProvider } from "./codex-provider.js";
import { createReservedProvider } from "./reserved.js";

const providers = [
  codexProvider,
  createReservedProvider({
    id: "cursor-cloud",
    name: "Cursor Cloud Agents",
    summary: "Later planner and builder using Cursor Cloud Agents.",
    auth: "cursor-login",
  }),
  createReservedProvider({
    id: "grokbot",
    name: "GrokBot",
    summary: "Later planner and builder using GrokBot.",
    auth: "grok-login",
  }),
];

let activeId = config.intelligence;

export function listProviders() {
  return providers.map((provider) => provider.getStatus());
}

export function getProvider(id = activeId) {
  const provider = providers.find((item) => item.id === id);
  if (!provider) {
    const error = new Error(`Unknown intelligence provider: ${id}`);
    error.status = 400;
    throw error;
  }
  return provider;
}

export function getIntelligenceStatus() {
  const active = getProvider(activeId);
  const status = active.getStatus();
  return {
    active: active.id,
    ready: Boolean(status.ready),
    providers: listProviders(),
  };
}

export function selectProvider(id) {
  const provider = getProvider(id);
  if (!provider.implemented) {
    const error = new Error(
      `${provider.name} is reserved as a later Omni planner and builder. Keep Codex selected until that adapter is wired.`,
    );
    error.status = 400;
    throw error;
  }
  activeId = provider.id;
  return getIntelligenceStatus();
}

export async function startProviderLogin(id = activeId) {
  return getProvider(id).startLogin();
}

export async function runIntelligenceChat(project, messages) {
  const provider = getProvider(activeId);
  const status = provider.getStatus();
  if (!status.ready) {
    const error = new Error(status.detail || `${provider.name} is not ready.`);
    error.status = status.loggedIn ? 400 : 401;
    throw error;
  }
  return provider.runChat(project, messages);
}

export async function runIntelligencePlan(project, messages) {
  const provider = getProvider(activeId);
  const status = provider.getStatus();
  if (!status.ready) {
    const error = new Error(status.detail || `${provider.name} is not ready.`);
    error.status = status.loggedIn ? 400 : 401;
    throw error;
  }
  return provider.plan(project, messages);
}
