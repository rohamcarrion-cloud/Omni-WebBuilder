import test from "node:test";
import assert from "node:assert/strict";
import { createMysqlAdapter } from "./mysql.js";

test("mysql adapter migrates and edits records when MySQL is available", async (t) => {
  let db;
  try {
    db = await createMysqlAdapter("omni_adapter_test");
  } catch (error) {
    t.skip(`MySQL is not available: ${error.message}`);
    return;
  }
  await db.migrate({
    collections: [
      {
        name: "metrics",
        label: "Metrics",
        fields: [{ name: "label", type: "text", required: true }],
      },
    ],
  });
  const created = await db.createRecord("metrics", { label: "Open projects" });
  assert.equal(created.label, "Open projects");
  await db.deleteRecord("metrics", created.id);
  await db.close();
});
