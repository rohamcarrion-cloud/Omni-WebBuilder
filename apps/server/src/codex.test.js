import test from "node:test";
import assert from "node:assert/strict";
import { parseLoginStatus } from "./codex.js";

test("parses ChatGPT Codex login status", () => {
  assert.deepEqual(parseLoginStatus("Logged in using ChatGPT"), {
    loggedIn: true,
    method: "chatgpt",
    raw: "Logged in using ChatGPT",
  });
});

test("parses signed-out Codex status", () => {
  const parsed = parseLoginStatus("Not logged in");
  assert.equal(parsed.loggedIn, false);
  assert.equal(parsed.method, "none");
});
