import { resolve } from "node:path";
import { createSqliteAdapter } from "./sqlite.js";
import { createMysqlAdapter } from "./mysql.js";
import { normalizeSchema, systemCollections } from "./schema.js";

const cache = new Map();

export async function openProjectDb(project) {
  if (!project.database || project.database === "none") {
    return null;
  }
  const key = `${project.id}:${project.database}`;
  if (cache.has(key)) return cache.get(key);

  let adapter;
  if (project.database === "mysql") {
    adapter = await createMysqlAdapter(`omni_${project.id.replaceAll("-", "").slice(0, 24)}`);
  } else {
    adapter = createSqliteAdapter(resolve(project.dir, "data", "app.sqlite"));
  }

  const schema = normalizeSchema({
    collections: [...systemCollections(), ...(project.schema?.collections || [])],
  });
  await adapter.migrate(schema);
  cache.set(key, adapter);
  return adapter;
}

export async function closeProjectDb(projectId) {
  for (const [key, adapter] of cache.entries()) {
    if (key.startsWith(`${projectId}:`)) {
      await adapter.close();
      cache.delete(key);
    }
  }
}
