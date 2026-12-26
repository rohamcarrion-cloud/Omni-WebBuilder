import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createSqliteAdapter } from "./sqlite.js";

test("sqlite adapter migrates and edits records", async () => {
  const dir = mkdtempSync(join(tmpdir(), "omni-sqlite-"));
  const db = createSqliteAdapter(join(dir, "app.sqlite"));
  await db.migrate({
    collections: [
      {
        name: "listings",
        label: "Listings",
        fields: [{ name: "title", type: "text", required: true }],
      },
    ],
  });
  const created = await db.createRecord("listings", { title: "Harbor" });
  assert.equal(created.title, "Harbor");
  const updated = await db.updateRecord("listings", created.id, { title: "North Dock" });
  assert.equal(updated.title, "North Dock");
  const rows = await db.listRecords("listings", { query: "dock" });
  assert.equal(rows.length, 1);
  assert.equal(await db.deleteRecord("listings", created.id), true);
  await db.close();
});
