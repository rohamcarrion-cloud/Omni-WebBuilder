import test from "node:test";
import assert from "node:assert/strict";
import { getIntelligenceStatus, getProvider, listProviders, selectProvider } from "./intelligence/index.js";
import { buildProjectPrompt } from "./intelligence/prompt.js";

test("lists Codex plus reserved planner builders", () => {
  const ids = listProviders().map((provider) => provider.id);
  assert.deepEqual(ids, ["codex", "cursor-cloud", "grokbot"]);
  assert.equal(getProvider("codex").implemented, true);
  assert.equal(getProvider("cursor-cloud").implemented, false);
  assert.equal(getProvider("grokbot").implemented, false);
});

test("keeps Codex as the active intelligence provider", () => {
  const status = getIntelligenceStatus();
  assert.equal(status.active, "codex");
  assert.equal(status.providers.find((provider) => provider.id === "cursor-cloud")?.ready, false);
});

test("refuses to activate a reserved provider", () => {
  assert.throws(() => selectProvider("grokbot"), /reserved/i);
  assert.equal(getIntelligenceStatus().active, "codex");
});

test("builds a shared project prompt for any builder", () => {
  const prompt = buildProjectPrompt(
    { name: "Signal Landing", template: "landing", database: "none" },
    [{ role: "user", content: "Change the brand" }],
  );
  assert.match(prompt, /Signal Landing/);
  assert.match(prompt, /Change the brand/);
  assert.match(prompt, /omni.json/);
});
