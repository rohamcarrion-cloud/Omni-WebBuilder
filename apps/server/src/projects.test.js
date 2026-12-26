import test from "node:test";
import assert from "node:assert/strict";
import { listTemplates } from "./templates.js";

test("templates include website and data starters", () => {
  const templates = listTemplates();
  const ids = templates.map((template) => template.id).sort();
  assert.deepEqual(ids, ["business", "dashboard", "directory", "landing", "members", "portfolio"]);
  assert.equal(templates.find((template) => template.id === "directory")?.database, "sqlite");
});
